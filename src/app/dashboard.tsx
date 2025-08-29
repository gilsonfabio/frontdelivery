import React, { useState, useEffect, useRef } from "react";
import {
  View,
  TextInput,
  FlatList,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Platform,
  Alert,
} from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import MapViewDirections from "react-native-maps-directions";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import { useLocalSearchParams } from "expo-router";

const { width, height } = Dimensions.get("window");
const GOOGLE_MAPS_APIKEY = process.env.EXPO_PUBLIC_GOOGLE_API_KEY || "AIzaSyALnY0SNaVxfFnlEO2XMJk5NfGX5xQYV58";

interface Suggestion {
  description: string;
  place_id: string;
}

export default function Dashboard() {
  const router = useRouter();
  const mapRef = useRef<MapView>(null);

  const [origin, setOrigin] = useState<any | null>(null);
  const [destination, setDestination] = useState<any | null>(null);

  const [originInput, setOriginInput] = useState("");
  const [destinationInput, setDestinationInput] = useState("");

  const [originSuggestions, setOriginSuggestions] = useState<Suggestion[]>([]);
  const [destinationSuggestions, setDestinationSuggestions] = useState<Suggestion[]>([]);

  const [originTimeout, setOriginTimeout] = useState<any>(null);
  const [destinationTimeout, setDestinationTimeout] = useState<any>(null);

  const { idUsr, name, title, saldo } = useLocalSearchParams<{
    idUsr?: string;
    name?: string;
    title?: string;
    saldo?: string;
  }>();

  // Solicitar localização atual
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permissão negada", "É necessário permitir acesso à localização.");
        return;
      }
      const loc = await Location.getCurrentPositionAsync({});
      setOrigin({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        description: "Minha localização",
      });
      setOriginInput("Minha localização");
      mapRef.current?.animateToRegion(
        {
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        },
        1000
      );
    })();
  }, []);

  // Buscar sugestões Google Places
  const fetchSuggestions = async (input: string, setSuggestions: any) => {
    if (input.length < 2) {
      setSuggestions([]);
      return;
    }
    try {
      const res = await fetch(
        `https://maps.googleapis.com/maps/api/place/autocomplete/json?key=${GOOGLE_MAPS_APIKEY}&input=${encodeURIComponent(
          input
        )}&language=pt-BR&types=geocode`
      );
      const data = await res.json();

      if (data.status === "REQUEST_DENIED") {
        console.error("Erro de chave da API:", data.error_message);
      }

      if (data.predictions) {
        setSuggestions(data.predictions);
      }
    } catch (error) {
      console.error("Erro ao buscar sugestões:", error);
    }
  };

  // Buscar detalhes de um local
  const fetchPlaceDetails = async (
    place_id: string,
    setLocation: any,
    setInput: any
  ) => {
    try {
      const res = await fetch(
        `https://maps.googleapis.com/maps/api/place/details/json?key=${GOOGLE_MAPS_APIKEY}&place_id=${place_id}&language=pt-BR`
      );
      const data = await res.json();
      if (data.result?.geometry?.location) {
        const loc = data.result.geometry.location;
        setLocation({
          latitude: loc.lat,
          longitude: loc.lng,
          description: data.result.formatted_address,
        });
        setInput(data.result.formatted_address);
      }
    } catch (error) {
      console.error("Erro ao buscar detalhes do place:", error);
    }
  };

  const handleSelecionarEncomenda = () => {
    if (!origin || !destination) {
      if (!origin) {
        setOrigin({
          description: "Rua 2, Vila Matilde, Goiânia, Goiás",
          latitude: -16.67025,
          longitude: -49.18543,
        });
      }
      if (!destination) {
        setDestination({
          description: "Rua 221, 117, Setor Leste Vila Nova, Goiânia, Goiás",
          latitude: -16.68019,
          longitude: -49.24033,
        });
      }
      return;
    }
  
    router.push({
      pathname: "./encomenda",
      params: {
        idUsr, 
        name, 
        origem: origin.description,
        origemLat: origin.latitude.toString(),
        origemLng: origin.longitude.toString(),
        destino: destination.description,
        destinoLat: destination.latitude.toString(),
        destinoLng: destination.longitude.toString(),
      },
    });
  };

  return (
    <View style={{ flex: 1 }}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={{ width, height }}
        initialRegion={{
          latitude: -23.55052,
          longitude: -46.633308,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
      >
        {origin && (
          <Marker
            coordinate={{ latitude: origin.latitude, longitude: origin.longitude }}
            title="Origem"
            description={origin.description}
          />
        )}
        {destination && (
          <Marker
            coordinate={{ latitude: destination.latitude, longitude: destination.longitude }}
            title="Destino"
            description={destination.description}
          />
        )}
        {origin && destination && (
          <MapViewDirections
            origin={origin}
            destination={destination}
            apikey={GOOGLE_MAPS_APIKEY}
            strokeWidth={4}
            strokeColor="blue"
            onReady={(result) => {
              mapRef.current?.fitToCoordinates(result.coordinates, {
                edgePadding: { top: 100, right: 50, bottom: 100, left: 50 },
                animated: true,
              });
            }}
          />
        )}
      </MapView>

      {/* Inputs sobrepostos */}
      <View style={{ position: "absolute", width: "100%", pointerEvents: "box-none" }}>
        {/* Origem */}
        <View style={[styles.inputContainer, { top: Platform.OS === "ios" ? 60 : 40 }]}>
          <TextInput
            style={styles.input}
            placeholder="Origem"
            value={originInput}
            onChangeText={(text) => {
              setOriginInput(text);
              if (originTimeout) clearTimeout(originTimeout);
              setOriginTimeout(
                setTimeout(() => fetchSuggestions(text, setOriginSuggestions), 400)
              );
            }}
          />
          {originSuggestions.length > 0 && (
            <FlatList
              keyboardShouldPersistTaps="handled"
              data={originSuggestions}
              keyExtractor={(item) => item.place_id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    fetchPlaceDetails(item.place_id, setOrigin, setOriginInput);
                    setOriginSuggestions([]);
                  }}
                >
                  <Text style={styles.suggestion}>{item.description}</Text>
                </TouchableOpacity>
              )}
              style={styles.suggestionsList}
            />
          )}
        </View>

        {/* Destino */}
        <View style={[styles.inputContainer, { top: Platform.OS === "ios" ? 130 : 110 }]}>
          <TextInput
            style={styles.input}
            placeholder="Destino"
            value={destinationInput}
            onChangeText={(text) => {
              setDestinationInput(text);
              if (destinationTimeout) clearTimeout(destinationTimeout);
              setDestinationTimeout(
                setTimeout(() => fetchSuggestions(text, setDestinationSuggestions), 400)
              );
            }}
          />
          {destinationSuggestions.length > 0 && (
            <FlatList
              keyboardShouldPersistTaps="handled"
              data={destinationSuggestions}
              keyExtractor={(item) => item.place_id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    fetchPlaceDetails(item.place_id, setDestination, setDestinationInput);
                    setDestinationSuggestions([]);
                  }}
                >
                  <Text style={styles.suggestion}>{item.description}</Text>
                </TouchableOpacity>
              )}
              style={styles.suggestionsList}
            />
          )}
        </View>
      </View>

      {/* Botão Confirmar */}
      <TouchableOpacity style={styles.confirmButton} onPress={handleSelecionarEncomenda}>
        <Text style={styles.confirmText}>Selecionar Encomenda</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  inputContainer: {
    position: "absolute",
    width: width - 20,
    alignSelf: "center",
  },
  input: {
    backgroundColor: "#FFF",
    borderRadius: 8,
    padding: 10,
    fontSize: 16,
    color: "#333",
    borderWidth: 1,
    borderColor: "#ddd",
  },
  suggestionsList: {
    backgroundColor: "#FFF",
    maxHeight: 200,
    borderRadius: 8,
    marginTop: 2,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  suggestion: {
    padding: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: "#ccc",
  },
  confirmButton: {
    position: "absolute",
    bottom: 50,
    alignSelf: "center",
    backgroundColor: "#28a745",
    padding: 15,
    borderRadius: 10,
  },
  confirmText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
});
