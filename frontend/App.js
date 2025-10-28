import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { Provider as PaperProvider } from 'react-native-paper';
import HomeScreen from './src/screens/HomeScreen';
import DocumentListScreen from './src/screens/DocumentListScreen';
import DocumentDetailScreen from './src/screens/DocumentDetailScreen';
import MergePDFScreen from './src/screens/MergePDFScreen';
import SplitPDFScreen from './src/screens/SplitPDFScreen';
import RotatePDFScreen from './src/screens/RotatePDFScreen';

const Stack = createStackNavigator();

export default function App() {
  return (
    <PaperProvider>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="Home"
          screenOptions={{
            headerStyle: {
              backgroundColor: '#6200ee',
            },
            headerTintColor: '#fff',
            headerTitleStyle: {
              fontWeight: 'bold',
            },
          }}
        >
          <Stack.Screen 
            name="Home" 
            component={HomeScreen}
            options={{ title: 'PDF Editor' }}
          />
          <Stack.Screen 
            name="DocumentList" 
            component={DocumentListScreen}
            options={{ title: 'My Documents' }}
          />
          <Stack.Screen 
            name="DocumentDetail" 
            component={DocumentDetailScreen}
            options={{ title: 'Document Details' }}
          />
          <Stack.Screen 
            name="MergePDF" 
            component={MergePDFScreen}
            options={{ title: 'Merge PDFs' }}
          />
          <Stack.Screen 
            name="SplitPDF" 
            component={SplitPDFScreen}
            options={{ title: 'Split PDF' }}
          />
          <Stack.Screen 
            name="RotatePDF" 
            component={RotatePDFScreen}
            options={{ title: 'Rotate PDF' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </PaperProvider>
  );
}
