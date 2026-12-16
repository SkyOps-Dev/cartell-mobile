// Port of frontend/lib/screens/devices/connect_hub_to_wifi/widgets/success_widget.dart: an outcome
// (unnumbered): FA circleCheck (70, amber), then the message ("Hub has successfully connected to
// the network." or "Successfully reconnected to the server."), and "Continue" (blue) → the
// feedback prompt (UserFeedback.requestUserFeedback; with its flag off, as in every store build,
// straight on), then the Hubs list. No exit button.

import React, { useEffect, useRef } from 'react';

import { RoundedButton } from '../../../../components/buttons/RoundedButton';
import { Icon } from '../../../../components/icons/Icon';
import { FontAwesomeIcons } from '../../../../components/icons/iconData';
import { PairingStepScaffold } from '../../../../components/pairing/PairingStepScaffold';
import { requestUserFeedback } from '../../../../components/UserFeedback';
import { GoToDevicesHomeScreen } from '../../../../state/devices/devicesBloc';
import { useReadDevicesBloc } from '../../../../state/devices/DevicesBlocContext';
import {
  kCartellBlue,
  kCartellYellow,
  MaterialColors,
} from '../../../../theme/colors';

export function SuccessWidget({ message }: { message: string }) {
  const readDevicesBloc = useReadDevicesBloc();
  // context.mounted, read once the stored flag has been read.
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  return (
    <PairingStepScaffold
      title={message}
      heroLeads
      hero={
        <Icon
          icon={FontAwesomeIcons.circleCheck}
          size={70}
          color={kCartellYellow}
        />
      }
    >
      <RoundedButton
        onPressed={() => {
          requestUserFeedback(
            'Device connect to network success',
            () => {
              readDevicesBloc().add(new GoToDevicesHomeScreen());
            },
            () => mounted.current,
          );
        }}
        title="Continue"
        buttonColor={kCartellBlue}
        buttonTitleColor={MaterialColors.black}
      />
    </PairingStepScaffold>
  );
}
