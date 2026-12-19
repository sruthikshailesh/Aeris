export interface AqiCategory {
  label: string;
  range: string;
  color: string;
  bgTint: string;
  summary: string;
  recommendations: string[];
}

export function getUsAqiCategory(aqi: number | null): AqiCategory {
  if (aqi === null || !Number.isFinite(aqi)) {
    return {
      label: 'Unavailable',
      range: '—',
      color: '#AAB5BA',
      bgTint: 'rgba(170,181,186,0.12)',
      summary: 'Air quality telemetry is currently unavailable for this location.',
      recommendations: ['Check back shortly after refreshing live atmospheric data.'],
    };
  }
  if (aqi <= 50) {
    return {
      label: 'Good',
      range: '0 – 50',
      color: '#78DCEB',
      bgTint: 'rgba(120,220,235,0.14)',
      summary: 'Air quality is clean and poses minimal health risk for most people.',
      recommendations: [
        'Ideal conditions for outdoor exercise, cycling, and open-air walks.',
        'Good opportunity to ventilate indoor spaces naturally.',
      ],
    };
  }
  if (aqi <= 100) {
    return {
      label: 'Moderate',
      range: '51 – 100',
      color: '#F2B879',
      bgTint: 'rgba(242,184,121,0.14)',
      summary: 'Air quality is acceptable, though sensitive individuals may experience mild irritation.',
      recommendations: [
        'Most outdoor activities remain comfortable.',
        'People sensitive to airborne particulates should monitor symptoms during prolonged exertion.',
      ],
    };
  }
  if (aqi <= 150) {
    return {
      label: 'Unhealthy for Sensitive Groups',
      range: '101 – 150',
      color: '#F09D58',
      bgTint: 'rgba(240,157,88,0.16)',
      summary: 'Elevated particulates may affect children, older adults, and those with respiratory conditions.',
      recommendations: [
        'Reduce prolonged or strenuous outdoor activity if you are sensitive.',
        'Keep windows closed during peak traffic or low-wind hours.',
      ],
    };
  }
  if (aqi <= 200) {
    return {
      label: 'Unhealthy',
      range: '151 – 200',
      color: '#E87A5F',
      bgTint: 'rgba(232,122,95,0.16)',
      summary: 'Everyone may begin to experience health effects; sensitive groups more seriously.',
      recommendations: [
        'Move high-intensity workouts indoors.',
        'Use indoor air filtration if available and consider a fitted mask outdoors.',
      ],
    };
  }
  if (aqi <= 300) {
    return {
      label: 'Very Unhealthy',
      range: '201 – 300',
      color: '#D96682',
      bgTint: 'rgba(217,102,130,0.18)',
      summary: 'Health alert: elevated risk for the entire population.',
      recommendations: [
        'Avoid outdoor physical exertion and keep indoor air recirculating through HEPA filters.',
        'Wear an N95/FFP2 respirator if stepping outside is necessary.',
      ],
    };
  }
  return {
    label: 'Hazardous',
    range: '301+',
    color: '#CF5363',
    bgTint: 'rgba(207,83,99,0.2)',
    summary: 'Emergency-level particulate concentration. Everyone should avoid outdoor exposure.',
    recommendations: [
      'Remain indoors with tightly sealed windows and active air purification.',
      'Follow guidance from local public health agencies.',
    ],
  };
}
