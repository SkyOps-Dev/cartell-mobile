// Port of frontend/lib/models/profile.dart (spec 05). Not cached, but its locations are, and so
// are their hubs: a profile read refreshes every hub it carries. A location or hub that cannot be
// read fails the parse, and with it the screen that asked for the profile.

import { Json, trackParse } from './jsonParser';
import { Location, parseLocation } from './location';

/** A class, as Flutter's is, so a log line prints it as Dart does: "Instance of 'Profile'". */
export class Profile {
  constructor(
    public user: number,
    public shouldSendNotification: boolean,
    public locations: Location[],
    public alexaEnabled: boolean,
  ) {}
}

export function parseProfile(json: Json): Profile {
  return trackParse(
    'Profile',
    json,
    j =>
      new Profile(
        j.user as number,
        j.should_send_notification as boolean,
        (j.locations as Json[]).map(parseLocation),
        j.alexa_enabled as boolean,
      ),
  );
}
