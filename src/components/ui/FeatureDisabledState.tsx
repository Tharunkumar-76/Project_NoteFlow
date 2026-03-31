'use client';

import React from 'react';
import ComingSoonState from './ComingSoonState';

interface FeatureDisabledStateProps {
  featureName: string;
}

export default function FeatureDisabledState({ featureName }: FeatureDisabledStateProps) {
  return <ComingSoonState featureName={featureName} />;
}
