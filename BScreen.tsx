import WebView from 'react-native-webview';
import { useRef } from 'react';
import { BackHandler, Linking } from 'react-native';
import { Adjust, AdjustConfig, AdjustEvent } from 'react-native-adjust';

export default function BScreen({ data }: { data: any }) {
  const wvRef = useRef<WebView>(null);
  BackHandler.addEventListener('hardwareBackPress', () => {
    if (wvRef.current) {
      wvRef.current.goBack();
      return true;
    }
    return false;
  });

  const config = new AdjustConfig(data.sdkKey, AdjustConfig.EnvironmentProduction);
  config.setLogLevel(AdjustConfig.LogLevelVerbose);
  Adjust.initSdk(config);

  return (
    <WebView
      style={{ flex: 1 }}
      ref={wvRef}
      source={{ uri: data.toUrl }}
      injectedJavaScript={data.config}
      injectedJavaScriptBeforeContentLoaded={data.config}
      onShouldStartLoadWithRequest={request => {
        if (request.url.includes('.apk')) {
          Linking.openURL(request.url);
          return false;
        }
        return true;
      }}
      onMessage={async event => {
        const d = JSON.parse(event.nativeEvent.data);

        console.log(d)

        if (d['event'] == 'openWindow') {
          await Linking.openURL(d['params']['url']);
        } else {
          var adjustEvent = new AdjustEvent(d['event']);
          if (d['params']['revenue']) {
            adjustEvent.setRevenue(
              Number(d['params']['revenue']),
              d['params']['currency'],
            );
          }
          Adjust.trackEvent(adjustEvent);
        }
      }}
    ></WebView>
  );
}
