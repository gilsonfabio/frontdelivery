import React, { useEffect, useRef, useState } from "react";
import { View, Text, Alert, StyleSheet, Dimensions } from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE, LatLng } from "react-native-maps";
import { useLocalSearchParams } from "expo-router";
import AnimatedRegion from "react-native-maps/lib/AnimatedRegion";
import axios from "axios";
import { api } from "@/server/api";

const { width, height } = Dimensions.get("window");
const GOOGLE_MAPS_APIKEY =
  process.env.EXPO_PUBLIC_GOOGLE_API_KEY ||
  "AIzaSyALnY0SNaVxfFnlEO2XMJk5NfGX5xQYV58";

interface Motorista {
  id: string;
  name: string;
  lat: number;
  lng: number;
  distance?: number;
}

export default function MotoristaScreen() {
  const params = useLocalSearchParams<Record<string, string>>();
  const mapRef = useRef<MapView>(null);
  const [motoristaProximo, setMotoristaProximo] = useState<Motorista | null>(null);
  const [distancia, setDistancia] = useState<string>("");
  const [tempo, setTempo] = useState<string>("");

  const origem: LatLng = {
    latitude: parseFloat(params.auxOriLat!),
    longitude: parseFloat(params.auxOriLng!),
  };
  const destino: LatLng = {
    latitude: parseFloat(params.auxDesLat!),
    longitude: parseFloat(params.auxDesLng!),
  };

  // Função para calcular distância aproximada (em metros)
  const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371e3; // metros
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) ** 2 +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // em metros
  };

  // Buscar motoristas e pegar o mais próximo
  const buscarMotoristaMaisProximo = async () => {
    try {
      const res = await api.post(`/searchDriver`, {
        lat: origem.latitude,
        lng: origem.longitude,
      });

      const dados: Motorista[] = res.data;

      const dadosOrdenados = dados
        .map((m) => ({
          ...m,
          distance: getDistance(origem.latitude, origem.longitude, m.lat, m.lng),
        }))
        .sort((a, b) => a.distance! - b.distance!);

      if (dadosOrdenados.length > 0) {
        const motoristaMaisProximo = dadosOrdenados[0];
        setMotoristaProximo(motoristaMaisProximo);
        calcularTempoDistancia(motoristaMaisProximo);
      }
    } catch (error) {
      Alert.alert("Erro", "Não foi possível buscar motoristas.");
    }
  };

  // Calcular tempo e distância com Google Distance Matrix API
  const calcularTempoDistancia = async (motorista: Motorista) => {
    try {
      const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${motorista.lat},${motorista.lng}&destinations=${origem.latitude},${origem.longitude}&key=${GOOGLE_MAPS_APIKEY}&mode=driving`;

      const response = await axios.get(url);
      const element = response.data.rows[0].elements[0];

      if (element.status === "OK") {
        setDistancia(element.distance.text);
        setTempo(element.duration.text);
      } else {
        setDistancia("N/A");
        setTempo("N/A");
      }
    } catch (error) {
      setDistancia("Erro");
      setTempo("Erro");
    }
  };

  useEffect(() => {
    buscarMotoristaMaisProximo();
  }, []);

  return (
    <View style={{ flex: 1 }}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={{ width, height }}
        initialRegion={{
          latitude: origem.latitude,
          longitude: origem.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
      >
        {/* Origem */}
        <Marker coordinate={origem} title="Origem" pinColor="green" />
        {/* Destino */}
        <Marker coordinate={destino} title="Destino" pinColor="red" />
        {/* Motorista mais próximo */}
        {motoristaProximo && (
          <Marker
            coordinate={{ latitude: motoristaProximo.lat, longitude: motoristaProximo.lng }}
            title={motoristaProximo.name}
            pinColor="blue"
          />
        )}
      </MapView>

      <View style={styles.infoContainer}>
        {motoristaProximo ? (
          <>
            <Text style={styles.title}>🚖 Motorista mais próximo:</Text>
            <Text>Nome: {motoristaProximo.name}</Text>
            <Text>Distância: {distancia}</Text>
            <Text>Tempo estimado: {tempo}</Text>
          </>
        ) : (
          <Text>Buscando motoristas...</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  infoContainer: {
    position: "absolute",
    bottom: 50,
    left: 20,
    right: 20,
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 10,
    elevation: 5,
  },
  title: {
    fontWeight: "bold",
    marginBottom: 5,
  },
});

