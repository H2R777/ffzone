import * as React from "react";

const MOBILE_BREAKPOINT = 768;

export function useDeviceInfo() {
  const [deviceType, setDeviceType] = React.useState<'desktop' | 'mobile' | 'tablet'>('desktop');

  React.useEffect(() => {
    const updateDeviceType = () => {
      if (window.innerWidth < MOBILE_BREAKPOINT) {
        setDeviceType('mobile');
      } else if (window.innerWidth < 1024) {
        setDeviceType('tablet');
      } else {
        setDeviceType('desktop');
      }
    };

    updateDeviceType();
    window.addEventListener('resize', updateDeviceType);
    return () => window.removeEventListener('resize', updateDeviceType);
  }, []);

  return deviceType;
}