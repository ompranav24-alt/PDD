import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { HomeScreen }     from '../screens/HomeScreen';
import { AnalyzeScreen }  from '../screens/AnalyzeScreen';
import { ReportScreen }   from '../screens/ReportScreen';
import { WellnessScreen } from '../screens/WellnessScreen';
import { ProfileScreen }  from '../screens/ProfileScreen';
import { LoginScreen }    from '../screens/LoginScreen';
import { SignupScreen }   from '../screens/SignupScreen';
import { CustomTabBar }   from './CustomTabBar';
import { useAppContext }  from '../store/AppContext';

export type RootTabParamList = {
  Home:     undefined;
  Analyze:  undefined;
  Report:   undefined;
  Wellness: undefined;
  Profile:  undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

export function AppNavigator() {
  const { userToken, currentScreen } = useAppContext();

  if (!userToken) {
    if (currentScreen === 'Signup') {
      return <SignupScreen />;
    }
    return <LoginScreen />;
  }

  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen name="Home"     component={HomeScreen} />
      <Tab.Screen name="Analyze"  component={AnalyzeScreen} />
      <Tab.Screen name="Report"   component={ReportScreen} />
      <Tab.Screen name="Wellness" component={WellnessScreen} />
      <Tab.Screen name="Profile"  component={ProfileScreen} />
    </Tab.Navigator>
  );
}
