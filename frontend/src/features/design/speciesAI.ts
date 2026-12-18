import { File } from "expo-file-system";
import { Platform } from "react-native";
import { api } from "../../lib/api";
import type { Photo } from "./media";

export type SpeciesPrediction = {
  suggestion: {
    id: number;
    scientific_name: string;
    species: string;
    name_vi: string;
  } | null;
  score: number;
  margin: number;
  needs_review: boolean;
};

export async function recognizeSpecies(photo: Photo) {
  const form = new FormData();
  const name = `wildlife.${photo.mime.split("/")[1] || "jpg"}`;

  if (Platform.OS === "web") {
    const response = await fetch(photo.uri);
    if (!response.ok) throw new Error("Could not read image");
    form.append("image", await response.blob(), name);
  } else {
    const file = new File(photo.uri);
    form.append("image", file, name);
  }

  const { data, error } = await api.post<SpeciesPrediction>(
    "/api/ai/species",
    form,
  );

  if (error) throw error;
  if (!data) throw new Error("No AI result");

  return data;
}
