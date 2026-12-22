// Port of GenericBloc, emitThenRefresh and RefreshState (frontend/lib/bloc/shared/*) on top of
// flutter_bloc 8 semantics (spec 06 §1). The app navigates by state: the screen shown is a function of the current state.
//
// - Every event runs its handler at once (flutter_bloc's default concurrent transformer).
// - emit() skips a state equal to the current one (Equatable: same class and equal props),
//   except the very first emit. Late emits after the handler finished are dropped.
// - A handler error goes to onErrorDuringEventHandle (logged by default).
// - The log lines are generic_bloc.dart's: each event handled and how long it took (debug builds
//   only), each next state, each pop and each handler error. A state prints as Equatable's
//   toString does: "<class>(<props>)" in debug builds, the class name in release builds.
// - Back-stack: non-poppable states stay off it; a state of the same class replaces the top.
//   popState(n) pops n + 1 and returns the last popped (or the fallback when only one is left).

import { AuthExpiredException } from '../services/exceptions';
import { DartDateTime } from '../utilities/dartDateTime';
import { dartString } from '../utilities/dartString';
import { getLogger } from '../utilities/logging';

const log = getLogger('generic_bloc.dart');

let lastTimestamp = 0;

/**
 * A state's `timestamp = DateTime.now()` prop, whose job is to make every emitted state distinct.
 * Its microseconds count upward, so two states made in the same microsecond still differ; it
 * prints as Dart's DateTime does.
 */
export function stateTimestamp(): DartDateTime {
  lastTimestamp = Math.max(lastTimestamp + 1, Date.now() * 1000);
  return new DartDateTime(lastTimestamp, false);
}

/**
 * Whether the data behind a screen has been re-checked against the server (bloc/shared/states.dart).
 * A screen opens at once from the model in hand; anything reporting hardware state shows
 * `checking` until the request returns, and `failed` instead of presenting a stale value as
 * current. Changing it is also what makes the re-emitted state differ from the first, since the
 * re-fetched model is the same object.
 */
export enum RefreshState {
  // The values are the text Dart prints for its enum, as a state's props show it in the log.
  checking = 'RefreshState.checking',
  ready = 'RefreshState.ready',
  failed = 'RefreshState.failed',
}

export abstract class GenericState {
  readonly isPoppable: boolean;
  constructor(isPoppable = true) {
    this.isPoppable = isPoppable;
  }
  /** Equatable props. Subclasses append their fields. */
  get props(): unknown[] {
    return [this.isPoppable];
  }

  /** Equatable's toString: stringify is on in debug builds only. */
  toString(): string {
    const name = this.constructor.name;
    return __DEV__ ? `${name}(${this.props.map(dartString).join(', ')})` : name;
  }
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) {
    return true;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return (
      a.length === b.length && a.every((value, i) => deepEqual(value, b[i]))
    );
  }
  if (a instanceof GenericState && b instanceof GenericState) {
    return statesEqual(a, b);
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const keysA = Object.keys(a as object);
    const keysB = Object.keys(b as object);
    return (
      keysA.length === keysB.length &&
      keysA.every(key =>
        deepEqual(
          (a as Record<string, unknown>)[key],
          (b as Record<string, unknown>)[key],
        ),
      )
    );
  }
  return false;
}

export function statesEqual(a: GenericState, b: GenericState): boolean {
  return a.constructor === b.constructor && deepEqual(a.props, b.props);
}

export type Emitter<S> = ((state: S) => void) & { readonly isDone: boolean };

export interface GenericEvent<S extends GenericState, B> {
  handleEvent(bloc: B, emit: Emitter<S>): Promise<void>;
}

/**
 * emitThenRefresh (bloc/shared/bloc.dart): shows the destination at once from the data in hand
 * (`checking`), then re-checks it and shows it again as `ready`, or as `failed` if the re-check
 * failed, leaving the user where they are. Neither is shown if another screen has been shown
 * meanwhile. An expired session is not a failed re-check: it goes on to the bloc's error handling.
 */
export async function emitThenRefresh<S extends GenericState>(
  emit: Emitter<S>,
  currentState: () => S,
  build: (refresh: RefreshState) => S,
  revalidate: () => Promise<unknown>,
): Promise<void> {
  const pending = build(RefreshState.checking);
  emit(pending);
  const supersededByAnotherScreen = () => !statesEqual(currentState(), pending);
  try {
    await revalidate();
    if (emit.isDone || supersededByAnotherScreen()) {
      return;
    }
    emit(build(RefreshState.ready));
  } catch (error) {
    if (error instanceof AuthExpiredException) {
      throw error;
    }
    log.w(
      `Revalidation failed, leaving last-known data on screen: ${dartString(
        error,
      )}`,
    );
    if (emit.isDone || supersededByAnotherScreen()) {
      return;
    }
    emit(build(RefreshState.failed));
  }
}

export class GenericBloc<S extends GenericState> {
  private current: S;
  private emitted = false;
  private closed = false;
  private stack: S[] = [];
  private listeners = new Set<() => void>();

  /**
   * Whether this bloc writes generic_bloc.dart's log lines. The pairing wizard's bloc is a plain
   * flutter_bloc Bloc in Flutter, with none of them.
   */
  protected readonly logsAsGenericBloc: boolean = true;

  constructor(startingState: S, readonly fallbackState: S) {
    this.current = startingState;
  }

  get state(): S {
    return this.current;
  }

  get isClosed(): boolean {
    return this.closed;
  }

  /** For useSyncExternalStore. */
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getState = () => this.current;

  add(event: GenericEvent<S, this>): void {
    if (this.closed) {
      return;
    }
    let done = false;
    const emit = ((state: S) => {
      if (done || this.closed) {
        return;
      }
      this.emitState(state);
    }) as Emitter<S>;
    Object.defineProperty(emit, 'isDone', { get: () => done || this.closed });
    // Every navigation is an event, so this is where per-navigation time is measured, in debug
    // builds only.
    const startedAt = __DEV__ && this.logsAsGenericBloc ? Date.now() : null;
    if (startedAt !== null) {
      log.i(`Handling event: ${dartString(event)}`);
    }
    event
      .handleEvent(this, emit)
      .catch(error => this.onErrorDuringEventHandle(error))
      .finally(() => {
        done = true;
        if (startedAt !== null) {
          log.i(
            `Handled ${event.constructor.name} in ${Date.now() - startedAt}ms`,
          );
        }
      });
  }

  protected onErrorDuringEventHandle(error: unknown): void {
    // Logged only, as Flutter does.
    if (this.logsAsGenericBloc) {
      log.e(`Error in generic bloc ${dartString(error)}`);
    }
  }

  private emitState(next: S) {
    if (this.emitted && statesEqual(next, this.current)) {
      return;
    }
    this.emitted = true;
    this.current = next;
    this.onTransition(next);
    this.listeners.forEach(listener => listener());
  }

  private onTransition(next: S) {
    if (this.logsAsGenericBloc) {
      log.i(`Next State: ${dartString(next)}`);
    }
    if (!next.isPoppable) {
      return;
    }
    const top = this.stack[this.stack.length - 1];
    if (top !== undefined && top.constructor === next.constructor) {
      this.stack.pop();
    }
    this.stack.push(next);
  }

  popState(numberOfPops = 1): S {
    if (this.logsAsGenericBloc) {
      // ObjectStack.toString: each state followed by a space.
      const stackText = this.stack
        .map(state => `${dartString(state)} `)
        .join('');
      log.i(
        `Is Empty: ${this.stack.length === 0}\nStack Size: ${
          this.stack.length
        }\n${stackText}`,
      );
    }
    if (this.stack.length === 1) {
      return this.fallbackState;
    }
    if (numberOfPops <= 0) {
      throw new Error('Cannot pop less than one state of stack');
    }
    let state = this.stack[this.stack.length - 1];
    for (let i = 0; i < numberOfPops + 1; i++) {
      if (this.stack.length === 0) {
        throw new Error('Stack is empty');
      }
      state = this.stack[this.stack.length - 1];
      this.stack.pop();
    }
    return state;
  }

  close() {
    this.closed = true;
  }
}
