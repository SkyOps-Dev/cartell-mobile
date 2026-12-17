// Port of frontend/lib/models/user.dart (spec 05 §3): parsing only.
// Flutter keeps one User object per id in a shared in-memory cache (DataPersistor). RN keeps a
// stand-in that only the side menu reads (services/data/userPersistor.ts), filled by setUser
// (accepted difference, the developer's decision 2026-12-17, PARITY_ISSUES P60).

import { trackParse } from './jsonParser';

/**
 * A class, as Flutter's is, so a log line prints it as Dart does: "Instance of 'User'". Flutter's
 * extends AbstractModel for DataPersistor<User>; this one stays plain until that cache is built.
 */
export class User {
  constructor(
    public id: number,
    public email: string,
    public firstName: string,
    public lastName: string,
    public phoneNo: string | null,
    public shouldSendEmails: boolean,
  ) {}
}

/** UserParser, through JsonParserErrorTracker as the app's parser registry wraps it. */
export function parseUser(json: Record<string, unknown>): User {
  return trackParse(
    'User',
    json,
    j =>
      new User(
        j.id as number,
        j.email as string,
        j.first_name as string,
        j.last_name as string,
        (j.phone_no as string | null | undefined) ?? null,
        j.should_send_emails as boolean,
      ),
  );
}
