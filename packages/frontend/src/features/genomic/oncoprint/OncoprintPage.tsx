import type { OncoprintAppConfiguration } from './types';
import OncoprintApp from './OncoprintApp';
import React from 'react';

interface OncoprintAppPageProps {
  configuration: OncoprintAppConfiguration;
}

const OncoprintAppPage = ({ configuration }: OncoprintAppPageProps) => {
  return <OncoprintApp clinicalTracks={configuration.clinicalTracks ?? []} />;
};

export default OncoprintAppPage;
