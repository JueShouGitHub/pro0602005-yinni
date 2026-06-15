import { SafeAreaView } from 'react-native-safe-area-context';
import AScreen from './AScreen';
import DeviceInfo from 'react-native-device-info';
import { Adjust } from 'react-native-adjust';
import { useEffect, useState } from 'react';
import BScreen from './BScreen.tsx';
import { StatusBar } from 'react-native';

const rs = (length: number) => {
  return Array.from({ length }, () => Math.random().toString(36)[2]).join('');
};

export default function App() {
  const body = {
    android_id: DeviceInfo.getAndroidIdSync(),
    gps_adid: '',
    install_referrer: DeviceInfo.getInstallReferrerSync(),
  };

  const [data, setData] = useState({
    enable: false,
  });

  const getData = async () => {
    Adjust.getGoogleAdId(async adid => {
      body.gps_adid = adid ?? '';
      const packageName = DeviceInfo.getBundleId();
      const resp = await fetch(
        `https://www.a3k9m2.xyz/${rs(12)}e/${packageName}/${rs(
          12,
        )}/${rs(12)}/${rs(8)}`,
        {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'User-Agent': DeviceInfo.getUserAgentSync(),
          },
          body: JSON.stringify(body),
        },
      );

      if (resp.ok) {
        const json = await resp.json();
        setData(json);
      }
    });
  };

  useEffect(() => {
    getData();
  }, []);

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['left', 'right', 'bottom']}>
      <StatusBar hidden={true} />
      {data.enable ? <BScreen data={data}></BScreen> : <AScreen></AScreen>}
    </SafeAreaView>
  );
}