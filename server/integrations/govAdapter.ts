export interface GovDispatchAdapterConfig {
  enabled: boolean;
  channelName: string;
  reasonDisabled: string;
}

export interface ExternalDispatchAttempt {
  attemptId: string;
  nagarFixReference: string;
  status: 'disabled' | 'simulated_queued' | 'rejected';
  externalReferenceId: string | null;
  verifiedAcknowledgement: boolean;
  message: string;
  timestamp: string;
}

export function getExternalAdapterStatus(): GovDispatchAdapterConfig {
  const enabled = process.env.ENABLE_EXTERNAL_GOV_FORWARDING === 'true';
  return {
    enabled,
    channelName: 'MP CM Helpline 181 / JMC Grievance Bridge',
    reasonDisabled: enabled
      ? 'Authorized bridge enabled via server configuration.'
      : 'External automated government forwarding is disabled until institutional API credentials and authorization are provisioned.',
  };
}

export async function dispatchToExternalChannel(params: {
  nagarFixReference: string;
  simulateOnly?: boolean;
}): Promise<ExternalDispatchAttempt> {
  const status = getExternalAdapterStatus();

  if (!status.enabled && !params.simulateOnly) {
    return {
      attemptId: `att-${Date.now()}`,
      nagarFixReference: params.nagarFixReference,
      status: 'disabled',
      externalReferenceId: null,
      verifiedAcknowledgement: false,
      message: status.reasonDisabled,
      timestamp: new Date().toISOString(),
    };
  }

  return {
    attemptId: `sim-att-${Date.now()}`,
    nagarFixReference: params.nagarFixReference,
    status: 'simulated_queued',
    externalReferenceId: null,
    verifiedAcknowledgement: false,
    message:
      'Simulated adapter contract verification only. No external government submission occurred and no official acknowledgement was received.',
    timestamp: new Date().toISOString(),
  };
}
