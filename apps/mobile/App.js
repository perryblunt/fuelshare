import React from "react";
import { Provider } from "react-redux";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { store } from "./src/store";
import { HomeScreen } from "./src/screens/HomeScreen";
import { TripShareScreen } from "./src/screens/TripShareScreen";

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <Provider store={store}>
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: "#0c1f14" },
            headerTintColor: "#ecfdf5",
            contentStyle: { backgroundColor: "#0f172a" }
          }}
        >
          <Stack.Screen name="FuelShare" component={HomeScreen} />
          <Stack.Screen name="TripShare" component={TripShareScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </Provider>
  );
}
