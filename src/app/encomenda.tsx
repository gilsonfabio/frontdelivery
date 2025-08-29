import React, { useState } from "react";
import { View, Text, Alert, Pressable, StyleSheet } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { api } from '@/server/api'
import { isAxiosError } from "axios"
import { useRouter } from "expo-router";

export default function EncomendaScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<Record<string, string>>();

  const [tamanho, setTamanho] = useState<string | null>(null);
  const [fragilidade, setFragilidade] = useState<string | null>(null);
  const [tipoItem, setTipoItem] = useState<string | null>(null);

  const confirmarViagem = () => {
    if (!tamanho || !fragilidade || !tipoItem) {
      Alert.alert("Atenção", "Selecione todas as opções da encomenda");
      return;
    }

    let preco = 10;
    if (tamanho === "Média") preco += 3;
    if (tamanho === "Grande") preco += 6;
    if (fragilidade === "Frágil") preco += 5;
    if (tipoItem === "Alimento") preco += 2;
    
    Alert.alert(
      "Encomenda Confirmada ✅",
      `📍 Origem: ${params.origem} (${params.origemLat}, ${params.origemLng})\n` +
      `🏁 Destino: ${params.destino} (${params.destinoLat}, ${params.destinoLng})\n\n` +
      `📦 Tamanho: ${tamanho}\n⚠️ Fragilidade: ${fragilidade}\n🍔 Tipo: ${tipoItem}\n\n` +
      `💰 Preço estimado: R$ ${preco.toFixed(2)}`
    );

    try {
      const response = api.post(`/newtravel`, {
        auxId: params.idUsr,
        auxName: params.name,
        auxOrigem: params.origem,
        auxOriLat: params.origemLat,
        auxOriLng: params.origemLng,
        auxDestino: params.destino,
        auxDesLat: params.destinoLat,
        auxDesLng: params.destinoLng,
        tamanho,
        fragilidade,
        tipoItem,
        preco
      })      
      router.push({
        pathname: "./motorista",
        params: {
          auxId: params.idUsr,
          auxName: params.name, 
          auxOriLat: params.origemLat,
          auxOriLng: params.origemLng,              
        },
      });         
    } catch (error) {
      if (isAxiosError(error)) {
        return Alert.alert(error.response?.data)
      }
      Alert.alert("Não foi possí­vel buscar motorista.")
    }
  };

  const OptionButton = ({ label, selected, onPress }: any) => (
    <Pressable
      style={[styles.option, selected && styles.optionSelected]}
      onPress={onPress}
    >
      <Text style={{ color: selected ? "#fff" : "#000" }}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Detalhes da Encomenda</Text>

      <Text style={styles.info}>📍 Origem: {params.origem}</Text>
      <Text style={styles.info}>🏁 Destino: {params.destino}</Text>

      <Text style={styles.subtitle}>📦 Tamanho</Text>
      <View style={styles.row}>
        {["Pequena", "Média", "Grande"].map((item) => (
          <OptionButton
            key={item}
            label={item}
            selected={tamanho === item}
            onPress={() => setTamanho(item)}
          />
        ))}
      </View>

      <Text style={styles.subtitle}>⚠️ Fragilidade</Text>
      <View style={styles.row}>
        {["Normal", "Frágil"].map((item) => (
          <OptionButton
            key={item}
            label={item}
            selected={fragilidade === item}
            onPress={() => setFragilidade(item)}
          />
        ))}
      </View>

      <Text style={styles.subtitle}>🍔 Tipo de Item</Text>
      <View style={styles.row}>
        {["Alimento", "Outros"].map((item) => (
          <OptionButton
            key={item}
            label={item}
            selected={tipoItem === item}
            onPress={() => setTipoItem(item)}
          />
        ))}
      </View>

      <Pressable style={styles.confirmButton} onPress={confirmarViagem}>
        <Text style={styles.confirmText}>Confirmar Viagem</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#f9f9f9" },
  title: { fontSize: 20, fontWeight: "bold", marginBottom: 20 },
  info: { fontSize: 14, marginBottom: 5 },
  subtitle: { fontSize: 16, marginTop: 15, marginBottom: 8 },
  row: { flexDirection: "row", gap: 10 },
  option: {
    padding: 10,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    backgroundColor: "#fff",
  },
  optionSelected: { backgroundColor: "#007AFF", borderColor: "#007AFF" },
  confirmButton: {
    marginTop: 30,
    padding: 15,
    borderRadius: 10,
    backgroundColor: "#28a745",
    alignItems: "center",
  },
  confirmText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
});
