// Port of frontend/lib/utilities/start_services.dart: the services registered once at launch,
// before the first screen (main.dart innerMain → registerServices).

import { AuthRequestManager } from './requests/authRequests';
import { ResultStatus } from './result';
import { getLogger } from '../utilities/logging';

const log = getLogger('start_services.dart');

let backgroundAuth: ReturnType<typeof setInterval> | null = null;

export function registerServices(): void {
  // registerPersistors() and registerParsers(): the caches are module singletons
  // (services/data/persistors.ts), made on first import; the parsers are plain functions.
  setupBackgroundAuth();
}

/**
 * Every 15 s for as long as the app runs, a session check (auth(), not forced). Its server probe
 * is what notices maintenance or a lost connection, and the server coming back.
 */
export function setupBackgroundAuth(): void {
  log.i('Starting Timer');

  let numTimesRun = 0;
  const manager = new AuthRequestManager();
  backgroundAuth = setInterval(async () => {
    log.i('running timer');
    numTimesRun++;
    log.i(`run#${numTimesRun}`);
    const result = await manager.auth({ shouldForceAuth: false });
    switch (result.status) {
      case ResultStatus.SUCCESS:
        log.i(`Authenticated Successfully ${numTimesRun}`);
        break;
      case ResultStatus.NOT_SIGNED_IN:
        log.i(`Not signed in; skipping auth ${numTimesRun}`);
        break;
      case ResultStatus.OFFLINE:
        log.i(`Server unreachable; skipping auth ${numTimesRun}`);
        break;
      case ResultStatus.FAILURE:
        log.w(`Failed to Authenticate: ${numTimesRun}`);
        break;
    }
  }, 15000);
}

/** For tests only. */
export function stopBackgroundAuthForTesting(): void {
  if (backgroundAuth !== null) {
    clearInterval(backgroundAuth);
    backgroundAuth = null;
  }
}
