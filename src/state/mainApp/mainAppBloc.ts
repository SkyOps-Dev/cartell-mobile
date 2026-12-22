// Port of the MainAppBloc (frontend/lib/bloc/main_app/*; spec 06 §4): the state machine of the
// signed-in shell. Made on a successful log in or auto sign-in, before the hub list is fetched,
// so by the time the shell appears it is already on the Hubs state.
//
// Built so far: the loading and Hubs states, GoToHubsScreenEvent and the error recovery; Account
// Settings and its three edit forms (name, password, phone number); All Event History; Help, the
// Alexa voice command guide and the hub light guide; GoBackNStatesEvent.
// showMessage (forwarding to the AuthBloc's message stream) is not ported: nothing in Flutter
// calls MainAppBloc.showMessage (dead code, D11).

import { Event } from '../../models/event';
import type { Profile } from '../../models/profile';
import type { User } from '../../models/user';
import { AuthRequestManager } from '../../services/requests/authRequests';
import { setEventData } from '../../services/requests/eventRequests';
import { setProfile, setUser } from '../../services/requests/userRequests';
import type { AuthBloc } from '../auth/authBloc';
import { AutoLoginEvent } from '../auth/authBloc';
import { DevicesBloc, GoToDevicesHomeScreen } from '../devices/devicesBloc';
import {
  Emitter,
  GenericBloc,
  GenericEvent,
  GenericState,
  RefreshState,
  stateTimestamp,
} from '../genericBloc';

// --- states ------------------------------------------------------------------------------

/** Every state carries a timestamp in its props, so every emit is distinct. */
export abstract class MainAppState extends GenericState {
  readonly timestamp = stateTimestamp();

  get props(): unknown[] {
    return [super.props, this.timestamp];
  }
}

/** The loading screen. Not poppable. */
export class IsLoadingMainAppState extends MainAppState {
  constructor() {
    super(false);
  }
}

/** The hubs area (its own DevicesBloc decides the screen). */
export class IsOnHubsScreenState extends MainAppState {}

/**
 * Account Settings. User and profile are null until both requests land: neither has a meaningful
 * empty value, so the screen is a skeleton until then.
 */
export class IsOnAccountSettingsScreenState extends MainAppState {
  constructor(
    readonly user: User | null = null,
    readonly profile: Profile | null = null,
  ) {
    super();
  }

  get props(): unknown[] {
    return [super.props, this.user, this.profile];
  }
}

/** The three edit forms. Not poppable. */
export class IsOnAccountSettingsEditNameScreenState extends MainAppState {
  constructor(readonly user: User) {
    super(false);
  }
}

export class IsOnAccountSettingsEditPasswordScreenState extends MainAppState {
  constructor(readonly user: User) {
    super(false);
  }
}

export class IsOnAccountSettingsEditPhoneNumberScreenState extends MainAppState {
  constructor(readonly user: User) {
    super(false);
  }
}

/** All Event History. `checking` while the first page is fetched (an empty Event till then). */
export class IsOnEventHistoryScreenState extends MainAppState {
  constructor(
    readonly event: Event,
    readonly refresh: RefreshState = RefreshState.ready,
  ) {
    super();
  }

  get props(): unknown[] {
    return [super.props, this.event, this.refresh];
  }
}

/** Help (screens/misc/contact_us.dart). */
export class IsOnContactUsScreenState extends MainAppState {}

/**
 * The Alexa voice command guide. `isConnected` is the profile's `alexa_enabled`, reloaded on the
 * way in. Not in props, as in Flutter (the timestamp keeps every emit distinct anyway).
 */
export class IsOnAlexaHelpScreenState extends MainAppState {
  constructor(readonly isConnected: boolean) {
    super();
  }
}

/** The hub light guide (screens/misc/hub_lights.dart). */
export class IsOnHubLightsHelpScreenState extends MainAppState {}

// --- bloc --------------------------------------------------------------------------------

export class MainAppBloc extends GenericBloc<MainAppState> {
  /** The DevicesBloc made for the last Hubs state shown (MainAppRouter sets it). */
  bloc: DevicesBloc | null = null;

  constructor(readonly parentBloc: AuthBloc) {
    super(new IsLoadingMainAppState(), new IsOnHubsScreenState());
    this.add(new GoToHubsScreenEvent());
  }

  protected onErrorDuringEventHandle(error: unknown): void {
    super.onErrorDuringEventHandle(error);
    this.recover();
  }

  private async recover(): Promise<void> {
    const result = await new AuthRequestManager().auth({
      shouldForceAuth: true,
    });
    if (result.failed) {
      this.parentBloc.add(new AutoLoginEvent());
    }
    this.add(new GoToHubsScreenEvent());
  }
}

export type MainAppEvent = GenericEvent<MainAppState, MainAppBloc>;

// --- events ------------------------------------------------------------------------------

/**
 * frontend/lib/bloc/main_app/events/go_to_hubs_screen_event.dart.
 * Already in the hubs area (e.g. the side menu's HUBs entry tapped inside a hub): re-emitting
 * would make a DevicesBloc nobody shows, so the live one is sent back to its list instead. A
 * closed one means the shell has not replaced it yet; that path emits.
 */
export class GoToHubsScreenEvent implements MainAppEvent {
  async handleEvent(bloc: MainAppBloc, emit: Emitter<MainAppState>) {
    const devices = bloc.bloc;
    if (
      bloc.state instanceof IsOnHubsScreenState &&
      devices !== null &&
      !devices.isClosed
    ) {
      devices.add(new GoToDevicesHomeScreen());
      return;
    }
    // Hands off to the DevicesBloc, which fetches for itself.
    emit(new IsOnHubsScreenState());
  }
}

/**
 * From the side menu (or back from an edit form): the skeleton at once, then the user and the
 * profile, fetched side by side. Like Dart's record `.wait`, both requests finish before a failure
 * is raised (to the error recovery: Hubs, or sign-in again). Leaving meanwhile (the skeleton has
 * the side menu) is respected: nothing jumps back.
 */
export class GoToAccountSettingsScreen implements MainAppEvent {
  async handleEvent(bloc: MainAppBloc, emit: Emitter<MainAppState>) {
    const pending = new IsOnAccountSettingsScreenState();
    emit(pending);

    const [user, profile] = await Promise.allSettled([setUser(), setProfile()]);
    if (user.status === 'rejected') {
      throw user.reason;
    }
    if (profile.status === 'rejected') {
      throw profile.reason;
    }

    if (emit.isDone || bloc.state !== pending) {
      return;
    }
    emit(new IsOnAccountSettingsScreenState(user.value, profile.value));
  }
}

/**
 * frontend/lib/bloc/main_app/events/go_to_event_history_screen.dart.
 * The side menu's Event History: the screen at once with an empty Event (`checking`, only the
 * list waits), then the first page. Leaving meanwhile is respected. A failed fetch goes to the
 * error recovery.
 */
export class GoToEventHistoryScreen implements MainAppEvent {
  async handleEvent(bloc: MainAppBloc, emit: Emitter<MainAppState>) {
    const pending = new IsOnEventHistoryScreenState(
      new Event(),
      RefreshState.checking,
    );
    emit(pending);

    const event = await setEventData();

    if (emit.isDone || bloc.state !== pending) {
      return;
    }
    emit(new IsOnEventHistoryScreenState(event));
  }
}

/**
 * The edit forms render from the user already in hand and do not fetch it again: a refresh
 * landing mid-edit would overwrite what was typed.
 */
export class GoToAccountSettingsEditNameScreenEvent implements MainAppEvent {
  constructor(readonly user: User) {}

  async handleEvent(_bloc: MainAppBloc, emit: Emitter<MainAppState>) {
    emit(new IsOnAccountSettingsEditNameScreenState(this.user));
  }
}

export class GoToAccountSettingsEditPasswordScreenEvent
  implements MainAppEvent
{
  constructor(readonly user: User) {}

  async handleEvent(_bloc: MainAppBloc, emit: Emitter<MainAppState>) {
    emit(new IsOnAccountSettingsEditPasswordScreenState(this.user));
  }
}

export class GoToAccountSettingsEditPhoneNumberScreenEvent
  implements MainAppEvent
{
  constructor(readonly user: User) {}

  async handleEvent(_bloc: MainAppBloc, emit: Emitter<MainAppState>) {
    emit(new IsOnAccountSettingsEditPhoneNumberScreenState(this.user));
  }
}

/**
 * frontend/lib/bloc/main_app/events/go_back_n_states_event.dart: the screen `statesToPop` steps
 * back on the back-stack (the Hubs state when nothing is left), emitted again as it was.
 */
export class GoBackNStatesEvent implements MainAppEvent {
  constructor(readonly statesToPop: number) {}

  async handleEvent(bloc: MainAppBloc, emit: Emitter<MainAppState>) {
    emit(bloc.popState(this.statesToPop));
  }
}

/**
 * frontend/lib/bloc/main_app/events/go_to_contact_us_screen.dart: Help, at once (nothing to
 * fetch). From the side menu and a flagged sensor's Contact Support.
 */
export class GoToContactUsScreen implements MainAppEvent {
  async handleEvent(_bloc: MainAppBloc, emit: Emitter<MainAppState>) {
    emit(new IsOnContactUsScreenState());
  }
}

/**
 * frontend/lib/bloc/main_app/events/go_to_alexa_help_screen_state.dart: Help's Alexa Voice
 * Commands. The loading screen while the profile is reloaded, then the guide with its Connected /
 * Not Connected badge. A failed reload goes to the error recovery.
 */
export class GoToAlexaHelpScreenState implements MainAppEvent {
  async handleEvent(_bloc: MainAppBloc, emit: Emitter<MainAppState>) {
    emit(new IsLoadingMainAppState());
    const profile = await setProfile();
    emit(new IsOnAlexaHelpScreenState(profile.alexaEnabled));
  }
}

/** frontend/lib/bloc/main_app/events/go_to_hub_lights_help_screen.dart: Help's Hub Light Guide. */
export class GoToHubLightsHelpScreenEvent implements MainAppEvent {
  async handleEvent(_bloc: MainAppBloc, emit: Emitter<MainAppState>) {
    emit(new IsOnHubLightsHelpScreenState());
  }
}
