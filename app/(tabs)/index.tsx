import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

type Meal = {
  id: string;
  name: string;
  calories: number;
  protein: number;
};

type WorkoutType = "Football" | "Muscu" | "Boxe" | "Autre";

type Workout = {
  id: string;
  type: WorkoutType;
  minutes: number;
  calories: number;
};

type WeightEntry = {
  id: string;
  weight: number;
  date: string;
};

type DayArchive = {
  id: string;
  date: string;
  calories: number;
  protein: number;
  burned: number;
  meals: Meal[];
  workouts: Workout[];
  weight?: number;
};

const STORAGE = "@mass70_memory_v5";

const CALORIE_TARGET = 3000;
const PROTEIN_TARGET = 130;
const START_WEIGHT = 61;
const TARGET_WEIGHT = 70;

const DEFAULT_MEALS: Meal[] = [
  {
    id: "rice",
    name: "🍚 Riz + sauce tomate + jambon",
    calories: 750,
    protein: 25,
  },
  {
    id: "pasta",
    name: "🍝 Pâtes + œufs + fromage blanc + emmental",
    calories: 900,
    protein: 50,
  },
  {
    id: "breakfast",
    name: "🥣 Petit-déjeuner",
    calories: 300,
    protein: 10,
  },
  {
    id: "banana",
    name: "🍌 Banane + yaourt",
    calories: 200,
    protein: 8,
  },
  {
    id: "gainer",
    name: "🥤 Shaker MASS70",
    calories: 306,
    protein: 14,
  },
  {
    id: "wrap1",
    name: "🌯 1 wrap cordon bleu",
    calories: 650,
    protein: 30,
  },
  {
    id: "wrap2",
    name: "🌯🌯 2 wraps cordon bleu",
    calories: 1300,
    protein: 60,
  },
  {
    id: "wrap3",
    name: "🌯🌯🌯 3 wraps cordon bleu",
    calories: 1950,
    protein: 90,
  },
];

const todayKey = () => {
  return new Date().toISOString().slice(0, 10);
};

const formatDate = (date: string) => {
  const parts = date.split("-");

  if (parts.length !== 3) {
    return date;
  }

  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

const workoutCalories = (
  type: WorkoutType,
  minutes: number,
  weight: number
) => {
  const met: Record<WorkoutType, number> = {
    Football: 10,
    Muscu: 6,
    Boxe: 10,
    Autre: 6.5,
  };

  return Math.max(
    1,
    Math.round(
      (met[type] * 3.5 * Math.max(weight, 40) / 200) *
        minutes
    )
  );
};

export default function HomeScreen() {
  const [meals, setMeals] = useState<Meal[]>(DEFAULT_MEALS);
  const [todayMeals, setTodayMeals] = useState<Meal[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [weights, setWeights] = useState<WeightEntry[]>([]);
  const [history, setHistory] = useState<DayArchive[]>([]);
  const [currentWeight, setCurrentWeight] = useState(61);

  const [mealModal, setMealModal] = useState(false);
  const [customMode, setCustomMode] = useState(false);
  const [workoutModal, setWorkoutModal] = useState(false);
  const [weightModal, setWeightModal] = useState(false);
  const [evolutionModal, setEvolutionModal] = useState(false);

  const [customName, setCustomName] = useState("");
  const [customCalories, setCustomCalories] = useState("");
  const [customProtein, setCustomProtein] = useState("");

  const [workoutType, setWorkoutType] =
    useState<WorkoutType>("Football");
  const [workoutMinutes, setWorkoutMinutes] =
    useState("");

  const [weightInput, setWeightInput] = useState("");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE)
      .then((raw) => {
        if (!raw) return;

        try {
          const saved = JSON.parse(raw);

          setMeals(
            saved.meals?.length
              ? saved.meals
              : DEFAULT_MEALS
          );

          setTodayMeals(saved.todayMeals || []);
          setWorkouts(saved.workouts || []);
          setWeights(saved.weights || []);
          setHistory(saved.history || []);

          setCurrentWeight(
            Number(saved.currentWeight) || START_WEIGHT
          );
        } catch {
          Alert.alert(
            "Mémoire",
            "Les anciennes données n'ont pas pu être chargées."
          );
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(
      STORAGE,
      JSON.stringify({
        meals,
        todayMeals,
        workouts,
        weights,
        history,
        currentWeight,
        savedDate: todayKey(),
      })
    ).catch(() => {});
  }, [
    meals,
    todayMeals,
    workouts,
    weights,
    history,
    currentWeight,
  ]);

  const consumedCalories = useMemo(() => {
    return todayMeals.reduce(
      (sum, meal) => sum + meal.calories,
      0
    );
  }, [todayMeals]);

  const consumedProtein = useMemo(() => {
    return todayMeals.reduce(
      (sum, meal) => sum + meal.protein,
      0
    );
  }, [todayMeals]);

  const burnedCalories = useMemo(() => {
    return workouts.reduce(
      (sum, workout) => sum + workout.calories,
      0
    );
  }, [workouts]);

  const effectiveTarget =
    CALORIE_TARGET + burnedCalories;

  const remainingCalories = Math.max(
    effectiveTarget - consumedCalories,
    0
  );

  const remainingProtein = Math.max(
    PROTEIN_TARGET - consumedProtein,
    0
  );

  const progress = Math.min(
    Math.max(
      (currentWeight - START_WEIGHT) /
        (TARGET_WEIGHT - START_WEIGHT),
      0
    ),
    1
  );

  const sortedWeights = useMemo(() => {
    return [...weights].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
  }, [weights]);

  const sortedHistory = useMemo(() => {
    return [...history].sort((a, b) =>
      b.date.localeCompare(a.date)
    );
  }, [history]);

  const previousDay = sortedHistory.find(
    (day) => day.date !== todayKey()
  );

  const caloriesDifference = previousDay
    ? consumedCalories - previousDay.calories
    : null;

  const proteinDifference = previousDay
    ? consumedProtein - previousDay.protein
    : null;

  const averageCalories = useMemo(() => {
    if (history.length === 0) return 0;

    const total = history.reduce(
      (sum, day) => sum + day.calories,
      0
    );

    return Math.round(total / history.length);
  }, [history]);

  const averageProtein = useMemo(() => {
    if (history.length === 0) return 0;

    const total = history.reduce(
      (sum, day) => sum + day.protein,
      0
    );

    return Math.round(total / history.length);
  }, [history]);

  const totalWorkouts = useMemo(() => {
    return history.reduce(
      (sum, day) => sum + day.workouts.length,
      0
    ) + workouts.length;
  }, [history, workouts]);

  const averageWeight = useMemo(() => {
    if (weights.length === 0) {
      return currentWeight;
    }

    const total = weights.reduce(
      (sum, entry) => sum + entry.weight,
      0
    );

    return total / weights.length;
  }, [weights, currentWeight]);

  const weightDifference =
    currentWeight - START_WEIGHT;

  const addMeal = (meal: Meal) => {
    setTodayMeals((previous) => [
      ...previous,
      {
        ...meal,
        id: `${meal.id}-${Date.now()}`,
      },
    ]);

    setMealModal(false);
    setCustomMode(false);
  };

  const addCustomMeal = () => {
    const name = customName.trim();

    const calories = Number(
      customCalories.replace(",", ".")
    );

    const protein = Number(
      customProtein.replace(",", ".") || 0
    );

    if (!name) {
      Alert.alert(
        "Repas personnalisé",
        "Écris le nom du repas."
      );
      return;
    }

    if (
      !Number.isFinite(calories) ||
      calories <= 0
    ) {
      Alert.alert(
        "Calories invalides",
        "Entre un nombre de calories supérieur à 0."
      );
      return;
    }

    if (
      !Number.isFinite(protein) ||
      protein < 0
    ) {
      Alert.alert(
        "Protéines invalides",
        "Entre une quantité de protéines valide."
      );
      return;
    }

    const meal: Meal = {
      id: `custom-${Date.now()}`,
      name: `🍽️ ${name}`,
      calories: Math.round(calories),
      protein: Math.round(protein),
    };

    setMeals((previous) => [
      meal,
      ...previous,
    ]);

    setTodayMeals((previous) => [
      ...previous,
      {
        ...meal,
        id: `${meal.id}-today`,
      },
    ]);

    setCustomName("");
    setCustomCalories("");
    setCustomProtein("");

    setCustomMode(false);
    setMealModal(false);
  };

  const addWorkout = () => {
    const minutes = Number(
      workoutMinutes.replace(",", ".")
    );

    if (
      !Number.isFinite(minutes) ||
      minutes <= 0
    ) {
      Alert.alert(
        "Séance invalide",
        "Entre la durée en minutes."
      );
      return;
    }

    const calories = workoutCalories(
      workoutType,
      minutes,
      currentWeight
    );

    const newWorkout: Workout = {
      id: `workout-${Date.now()}`,
      type: workoutType,
      minutes: Math.round(minutes),
      calories,
    };

    setWorkouts((previous) => [
      ...previous,
      newWorkout,
    ]);

    setWorkoutMinutes("");
    setWorkoutModal(false);
  };

  const removeWorkout = (id: string) => {
    Alert.alert(
      "Supprimer la séance ?",
      "Les calories seront automatiquement retirées du budget quotidien.",
      [
        {
          text: "Annuler",
          style: "cancel",
        },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: () => {
            setWorkouts((previous) =>
              previous.filter(
                (workout) =>
                  workout.id !== id
              )
            );
          },
        },
      ]
    );
  };

  const removeMeal = (index: number) => {
    setTodayMeals((previous) =>
      previous.filter(
        (_, mealIndex) =>
          mealIndex !== index
      )
    );
  };

  const saveWeight = () => {
    const value = Number(
      weightInput.replace(",", ".")
    );

    if (
      !Number.isFinite(value) ||
      value <= 0 ||
      value > 300
    ) {
      Alert.alert(
        "Poids invalide",
        "Entre un poids valide."
      );
      return;
    }

    setCurrentWeight(value);

    setWeights((previous) => [
      ...previous,
      {
        id: `weight-${Date.now()}`,
        weight: value,
        date: todayKey(),
      },
    ]);

    setWeightInput("");
    setWeightModal(false);
  };

  const finishDay = () => {
    if (
      todayMeals.length === 0 &&
      workouts.length === 0
    ) {
      Alert.alert(
        "Journée vide",
        "Ajoute au moins un repas ou une séance avant de terminer."
      );
      return;
    }

    const archive: DayArchive = {
      id: `day-${Date.now()}`,
      date: todayKey(),
      calories: consumedCalories,
      protein: consumedProtein,
      burned: burnedCalories,
      meals: todayMeals,
      workouts,
      weight: currentWeight,
    };

    setHistory((previous) => [
      archive,
      ...previous.filter(
        (day) => day.date !== todayKey()
      ),
    ].slice(0, 90));

    setTodayMeals([]);
    setWorkouts([]);

    Alert.alert(
      "Journée terminée ✅",
      "Le bilan a été enregistré. Une nouvelle journée commence."
    );
  };

  const renderDifference = (
    value: number | null,
    suffix: string
  ) => {
    if (value === null) {
      return "Pas encore de comparaison";
    }

    if (value === 0) {
      return `= 0 ${suffix}`;
    }

    return `${value > 0 ? "+" : ""}${value} ${suffix}`;
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.logo}>
          MASS70
        </Text>

        <Text style={styles.subtitle}>
          Ton objectif. Ta progression.
        </Text>

        {/* OBJECTIF POIDS */}

        <View style={styles.hero}>
          <Text style={styles.heroLabel}>
            Objectif poids
          </Text>

          <Text style={styles.heroWeight}>
            {TARGET_WEIGHT} kg
          </Text>

          <Text style={styles.heroSub}>
            Progression depuis {START_WEIGHT} kg
          </Text>

          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                {
                  width: `${Math.max(
                    progress * 100,
                    3
                  )}%`,
                },
              ]}
            />
          </View>

          <Text style={styles.weightLine}>
            {currentWeight.toFixed(1)} kg →{" "}
            {TARGET_WEIGHT} kg
          </Text>

          <Text style={styles.weightProgress}>
            {weightDifference >= 0 ? "+" : ""}
            {weightDifference.toFixed(1)} kg
            depuis le départ
          </Text>
        </View>

        {/* STATS */}

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.emoji}>
              🔥
            </Text>

            <Text style={styles.label}>
              Calories
            </Text>

            <Text style={styles.value}>
              {consumedCalories}
            </Text>

            <Text style={styles.target}>
              / {effectiveTarget} kcal
            </Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.emoji}>
              💪
            </Text>

            <Text style={styles.label}>
              Protéines
            </Text>

            <Text style={styles.value}>
              {consumedProtein} g
            </Text>

            <Text style={styles.target}>
              / {PROTEIN_TARGET} g
            </Text>
          </View>
        </View>

        <View style={styles.remaining}>
          <View>
            <Text style={styles.label}>
              Encore à manger
            </Text>

            <Text style={styles.remainingValue}>
              {remainingCalories} kcal
            </Text>
          </View>

          <View>
            <Text style={styles.label}>
              Protéines
            </Text>

            <Text style={styles.remainingValue}>
              {remainingProtein} g
            </Text>
          </View>
        </View>

        {burnedCalories > 0 && (
          <View style={styles.burned}>
            <Text style={styles.burnedText}>
              🔥 +{burnedCalories} kcal de
              budget grâce à l'entraînement
            </Text>
          </View>
        )}

        {/* COMPARAISON VEILLE */}

        {previousDay && (
          <View style={styles.comparison}>
            <Text style={styles.comparisonTitle}>
              📊 Par rapport à ta dernière
              journée
            </Text>

            <Text style={styles.comparisonText}>
              Calories :{" "}
              {renderDifference(
                caloriesDifference,
                "kcal"
              )}
            </Text>

            <Text style={styles.comparisonText}>
              Protéines :{" "}
              {renderDifference(
                proteinDifference,
                "g"
              )}
            </Text>
          </View>
        )}

        {/* AJOUTER */}

        <Text style={styles.section}>
          Ajouter
        </Text>

        <Pressable
          style={styles.action}
          onPress={() => {
            setCustomMode(false);
            setMealModal(true);
          }}
        >
          <Text style={styles.actionEmoji}>
            🍽️
          </Text>

          <View style={styles.actionText}>
            <Text style={styles.actionTitle}>
              Ajouter un repas
            </Text>

            <Text style={styles.actionSub}>
              Repas rapides + wraps +
              personnalisé
            </Text>
          </View>

          <Text style={styles.arrow}>
            ›
          </Text>
        </Pressable>

        <Pressable
          style={styles.action}
          onPress={() =>
            setWorkoutModal(true)
          }
        >
          <Text style={styles.actionEmoji}>
            🏋️
          </Text>

          <View style={styles.actionText}>
            <Text style={styles.actionTitle}>
              Ajouter un entraînement
            </Text>

            <Text style={styles.actionSub}>
              Calories calculées
              automatiquement
            </Text>
          </View>

          <Text style={styles.arrow}>
            ›
          </Text>
        </Pressable>

        <Pressable
          style={styles.action}
          onPress={() => {
            setWeightInput(
              String(currentWeight)
            );
            setWeightModal(true);
          }}
        >
          <Text style={styles.actionEmoji}>
            ⚖️
          </Text>

          <View style={styles.actionText}>
            <Text style={styles.actionTitle}>
              Enregistrer mon poids
            </Text>

            <Text style={styles.actionSub}>
              Aujourd'hui :{" "}
              {currentWeight.toFixed(1)} kg
            </Text>
          </View>

          <Text style={styles.arrow}>
            ›
          </Text>
        </Pressable>

        {/* EVOLUTION */}

        <Pressable
          style={styles.evolutionButton}
          onPress={() =>
            setEvolutionModal(true)
          }
        >
          <View>
            <Text style={styles.evolutionTitle}>
              📈 Voir mon évolution
            </Text>

            <Text style={styles.evolutionSub}>
              Poids · calories · protéines ·
              entraînements
            </Text>
          </View>

          <Text style={styles.arrow}>
            ›
          </Text>
        </Pressable>

        {/* TERMINER JOURNÉE */}

        <Pressable
          style={styles.finishButton}
          onPress={finishDay}
        >
          <Text style={styles.finishText}>
            ✓ Terminer la journée
          </Text>

          <Text style={styles.finishSub}>
            Archiver aujourd'hui et commencer
            une nouvelle journée
          </Text>
        </Pressable>

        {/* REPAS DU JOUR */}

        <Text style={styles.section}>
          Repas d'aujourd'hui
        </Text>

        {todayMeals.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>
              Aucun repas enregistré
            </Text>
          </View>
        ) : (
          todayMeals.map((meal, index) => (
            <View
              style={styles.row}
              key={`${meal.id}-${index}`}
            >
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>
                  {meal.name}
                </Text>

                <Text style={styles.rowSub}>
                  {meal.calories} kcal ·{" "}
                  {meal.protein} g protéines
                </Text>
              </View>

              <Pressable
                onPress={() =>
                  removeMeal(index)
                }
                hitSlop={10}
              >
                <Text style={styles.delete}>
                  ×
                </Text>
              </Pressable>
            </View>
          ))
        )}

        {/* ACTIVITÉ */}

        <Text style={styles.section}>
          Activité aujourd'hui
        </Text>

        {workouts.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>
              Aucune séance
            </Text>
          </View>
        ) : (
          <View style={styles.activity}>
            <View style={styles.activityHeader}>
              <Text style={styles.activityTitle}>
                Séances
              </Text>

              <Text style={styles.target}>
                🔥 {burnedCalories} kcal
              </Text>
            </View>

            {workouts.map((workout) => (
              <View
                style={styles.workoutRow}
                key={workout.id}
              >
                <View style={styles.rowText}>
                  <Text style={styles.rowTitle}>
                    {workout.type}
                  </Text>

                  <Text style={styles.rowSub}>
                    {workout.minutes} min ·{" "}
                    {workout.calories} kcal
                    calculées
                  </Text>
                </View>

                <Pressable
                  style={styles.deleteWorkout}
                  onPress={() =>
                    removeWorkout(
                      workout.id
                    )
                  }
                >
                  <Text
                    style={
                      styles.deleteWorkoutText
                    }
                  >
                    Supprimer
                  </Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}

        <View style={styles.memory}>
          <Text style={styles.memoryTitle}>
            🧠 Mémoire MASS70
          </Text>

          <Text style={styles.memoryText}>
            {meals.length} repas mémorisés ·{" "}
            {weights.length} pesées ·{" "}
            {history.length} journées archivées
          </Text>

          <Text style={styles.memoryText}>
            Les données restent sauvegardées
            après fermeture de l'application.
          </Text>
        </View>
      </ScrollView>

      {/* =====================================================
          MODAL REPAS
      ===================================================== */}

      <Modal
        visible={mealModal}
        transparent
        animationType="slide"
        onRequestClose={() =>
          setMealModal(false)
        }
      >
        <KeyboardAvoidingView
          style={styles.keyboardContainer}
          behavior={
            Platform.OS === "ios"
              ? "padding"
              : "height"
          }
        >
          <View style={styles.overlay}>
            <View style={styles.modal}>
              {!customMode ? (
                <>
                  <Text style={styles.modalTitle}>
                    🍽️ Ajouter un repas
                  </Text>

                  <Text style={styles.modalSub}>
                    Choisis un repas ou crée le
                    tien.
                  </Text>

                  <ScrollView
                    style={{ maxHeight: 470 }}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={
                      false
                    }
                  >
                    {meals.map((meal) => (
                      <Pressable
                        style={styles.choice}
                        key={meal.id}
                        onPress={() =>
                          addMeal(meal)
                        }
                      >
                        <View
                          style={styles.rowText}
                        >
                          <Text
                            style={
                              styles.rowTitle
                            }
                          >
                            {meal.name}
                          </Text>

                          <Text
                            style={styles.rowSub}
                          >
                            {meal.calories} kcal ·{" "}
                            {meal.protein} g
                            protéines
                          </Text>
                        </View>

                        <Text
                          style={styles.plus}
                        >
                          +
                        </Text>
                      </Pressable>
                    ))}

                    <Pressable
                      style={styles.customChoice}
                      onPress={() =>
                        setCustomMode(true)
                      }
                    >
                      <Text
                        style={styles.customTitle}
                      >
                        ✏️ Repas personnalisé
                      </Text>

                      <Text
                        style={styles.rowSub}
                      >
                        Écris le nom, les calories
                        et les protéines.
                      </Text>
                    </Pressable>
                  </ScrollView>

                  <Pressable
                    style={styles.close}
                    onPress={() =>
                      setMealModal(false)
                    }
                  >
                    <Text
                      style={styles.closeText}
                    >
                      Fermer
                    </Text>
                  </Pressable>
                </>
              ) : (
                <>
                  <Text style={styles.modalTitle}>
                    ✏️ Repas personnalisé
                  </Text>

                  <Text style={styles.modalSub}>
                    Ajoute n'importe quel repas
                    avec ses valeurs.
                  </Text>

                  <ScrollView
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={
                      false
                    }
                    contentContainerStyle={{
                      paddingBottom: 10,
                    }}
                  >
                    <Text style={styles.inputLabel}>
                      Nom du repas
                    </Text>

                    <TextInput
                      value={customName}
                      onChangeText={setCustomName}
                      placeholder="Ex : Burger maison"
                      placeholderTextColor="#8B93A7"
                      style={styles.input}
                      returnKeyType="next"
                    />

                    <Text style={styles.inputLabel}>
                      Calories
                    </Text>

                    <TextInput
                      value={customCalories}
                      onChangeText={
                        setCustomCalories
                      }
                      placeholder="Ex : 850"
                      placeholderTextColor="#8B93A7"
                      keyboardType="numeric"
                      style={styles.input}
                    />

                    <Text style={styles.inputLabel}>
                      Protéines
                    </Text>

                    <TextInput
                      value={customProtein}
                      onChangeText={
                        setCustomProtein
                      }
                      placeholder="Ex : 45"
                      placeholderTextColor="#8B93A7"
                      keyboardType="numeric"
                      style={styles.input}
                    />

                    <View style={styles.buttons}>
                      <Pressable
                        style={styles.secondary}
                        onPress={() => {
                          setCustomMode(false);
                        }}
                      >
                        <Text
                          style={
                            styles.secondaryText
                          }
                        >
                          Retour
                        </Text>
                      </Pressable>

                      <Pressable
                        style={styles.primary}
                        onPress={addCustomMeal}
                        hitSlop={8}
                      >
                        <Text
                          style={
                            styles.primaryText
                          }
                        >
                          ✓ VALIDER LE REPAS
                        </Text>
                      </Pressable>
                    </View>

                    <Pressable
                      style={styles.cancelLarge}
                      onPress={() => {
                        setCustomMode(false);
                        setMealModal(false);
                      }}
                    >
                      <Text
                        style={styles.closeText}
                      >
                        Annuler
                      </Text>
                    </Pressable>
                  </ScrollView>
                </>
              )}
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* =====================================================
          MODAL ENTRAÎNEMENT
      ===================================================== */}

      <Modal
        visible={workoutModal}
        transparent
        animationType="fade"
        onRequestClose={() =>
          setWorkoutModal(false)
        }
      >
        <KeyboardAvoidingView
          style={styles.keyboardContainer}
          behavior={
            Platform.OS === "ios"
              ? "padding"
              : "height"
          }
        >
          <View style={styles.centerOverlay}>
            <View style={styles.smallModal}>
              <Text style={styles.modalTitle}>
                🏋️ Ajouter une séance
              </Text>

              <Text style={styles.modalSub}>
                Les calories sont calculées
                automatiquement selon le sport,
                la durée et ton poids.
              </Text>

              <View style={styles.types}>
                {(
                  [
                    "Football",
                    "Muscu",
                    "Boxe",
                    "Autre",
                  ] as WorkoutType[]
                ).map((type) => (
                  <Pressable
                    key={type}
                    onPress={() =>
                      setWorkoutType(type)
                    }
                    style={[
                      styles.type,
                      workoutType === type &&
                        styles.typeActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.typeText,
                        workoutType === type &&
                          styles.typeTextActive,
                      ]}
                    >
                      {type}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <TextInput
                value={workoutMinutes}
                onChangeText={
                  setWorkoutMinutes
                }
                placeholder="Durée en minutes"
                placeholderTextColor="#8B93A7"
                keyboardType="numeric"
                style={styles.input}
              />

              {workoutMinutes &&
                Number(workoutMinutes) > 0 && (
                  <View style={styles.preview}>
                    <Text
                      style={styles.previewText}
                    >
                      🔥 ≈{" "}
                      {workoutCalories(
                        workoutType,
                        Number(workoutMinutes),
                        currentWeight
                      )}{" "}
                      kcal
                    </Text>
                  </View>
                )}

              <View style={styles.buttons}>
                <Pressable
                  style={styles.secondary}
                  onPress={() =>
                    setWorkoutModal(false)
                  }
                >
                  <Text
                    style={
                      styles.secondaryText
                    }
                  >
                    Annuler
                  </Text>
                </Pressable>

                <Pressable
                  style={styles.primary}
                  onPress={addWorkout}
                >
                  <Text
                    style={styles.primaryText}
                  >
                    ✓ VALIDER
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* =====================================================
          MODAL POIDS
      ===================================================== */}

      <Modal
        visible={weightModal}
        transparent
        animationType="fade"
        onRequestClose={() =>
          setWeightModal(false)
        }
      >
        <KeyboardAvoidingView
          style={styles.keyboardContainer}
          behavior={
            Platform.OS === "ios"
              ? "padding"
              : "height"
          }
        >
          <View style={styles.centerOverlay}>
            <View style={styles.smallModal}>
              <Text style={styles.modalTitle}>
                ⚖️ Ton poids
              </Text>

              <Text style={styles.modalSub}>
                Enregistre ton poids pour suivre
                ton évolution.
              </Text>

              <TextInput
                value={weightInput}
                onChangeText={setWeightInput}
                placeholder="Ex : 63.5"
                placeholderTextColor="#8B93A7"
                keyboardType="decimal-pad"
                style={styles.weightInput}
                autoFocus
              />

              <Pressable
                style={styles.primaryFull}
                onPress={saveWeight}
              >
                <Text
                  style={styles.primaryText}
                >
                  ✓ VALIDER LE POIDS
                </Text>
              </Pressable>

              <Pressable
                style={styles.close}
                onPress={() =>
                  setWeightModal(false)
                }
              >
                <Text
                  style={styles.closeText}
                >
                  Annuler
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* =====================================================
          MODAL ÉVOLUTION
      ===================================================== */}

      <Modal
        visible={evolutionModal}
        transparent
        animationType="slide"
        onRequestClose={() =>
          setEvolutionModal(false)
        }
      >
        <SafeAreaView style={styles.evolutionSafe}>
          <View style={styles.evolutionModal}>
            <View style={styles.evolutionHeader}>
              <View>
                <Text
                  style={styles.evolutionModalTitle}
                >
                  📈 Mon évolution
                </Text>

                <Text
                  style={styles.evolutionModalSub}
                >
                  Ton historique MASS70
                </Text>
              </View>

              <Pressable
                style={styles.xButton}
                onPress={() =>
                  setEvolutionModal(false)
                }
              >
                <Text style={styles.xText}>
                  ×
                </Text>
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingBottom: 40,
              }}
            >
              {/* POIDS */}

              <View style={styles.evolutionCard}>
                <Text
                  style={styles.evolutionCardTitle}
                >
                  ⚖️ Poids
                </Text>

                <Text
                  style={styles.bigEvolutionValue}
                >
                  {currentWeight.toFixed(1)} kg
                </Text>

                <Text
                  style={styles.evolutionMuted}
                >
                  Objectif : {TARGET_WEIGHT} kg
                </Text>

                <View
                  style={styles.evolutionTrack}
                >
                  <View
                    style={[
                      styles.evolutionFill,
                      {
                        width: `${Math.max(
                          progress * 100,
                          2
                        )}%`,
                      },
                    ]}
                  />
                </View>

                <Text
                  style={styles.evolutionMuted}
                >
                  {weightDifference >= 0
                    ? "+"
                    : ""}
                  {weightDifference.toFixed(1)} kg
                  depuis {START_WEIGHT} kg
                </Text>

                <Text
                  style={styles.historyTitle}
                >
                  Historique des pesées
                </Text>

                {sortedWeights.length === 0 ? (
                  <Text
                    style={styles.evolutionMuted}
                  >
                    Aucune pesée enregistrée.
                  </Text>
                ) : (
                  sortedWeights
                    .slice()
                    .reverse()
                    .slice(0, 10)
                    .map((entry, index, array) => {
                      const next =
                        array[index + 1];

                      const difference =
                        next
                          ? entry.weight -
                            next.weight
                          : null;

                      return (
                        <View
                          style={
                            styles.historyRow
                          }
                          key={entry.id}
                        >
                          <View>
                            <Text
                              style={
                                styles.historyDate
                              }
                            >
                              {formatDate(
                                entry.date
                              )}
                            </Text>

                            <Text
                              style={
                                styles.historyWeight
                              }
                            >
                              {entry.weight.toFixed(
                                1
                              )}{" "}
                              kg
                            </Text>
                          </View>

                          {difference !== null && (
                            <Text
                              style={
                                styles.historyDifference
                              }
                            >
                              {difference >= 0
                                ? "+"
                                : ""}
                              {difference.toFixed(
                                1
                              )} kg
                            </Text>
                          )}
                        </View>
                      );
                    })
                )}
              </View>

              {/* CALORIES */}

              <View style={styles.evolutionCard}>
                <Text
                  style={styles.evolutionCardTitle}
                >
                  🔥 Calories
                </Text>

                <Text
                  style={styles.bigEvolutionValue}
                >
                  {averageCalories || consumedCalories}{" "}
                  kcal
                </Text>

                <Text
                  style={styles.evolutionMuted}
                >
                  Moyenne des journées terminées
                </Text>

                <View
                  style={styles.goalLine}
                >
                  <Text
                    style={styles.goalText}
                  >
                    Objectif
                  </Text>

                  <Text
                    style={styles.goalText}
                  >
                    {CALORIE_TARGET} kcal
                  </Text>
                </View>

                {sortedHistory.length > 0 ? (
                  sortedHistory
                    .slice(0, 7)
                    .map((day) => (
                      <View
                        style={styles.historyRow}
                        key={day.id}
                      >
                        <View>
                          <Text
                            style={
                              styles.historyDate
                            }
                          >
                            {formatDate(
                              day.date
                            )}
                          </Text>

                          <Text
                            style={
                              styles.historyWeight
                            }
                          >
                            {day.calories} kcal
                          </Text>
                        </View>

                        <Text
                          style={
                            day.calories >=
                            CALORIE_TARGET
                              ? styles.good
                              : styles.warning
                          }
                        >
                          {day.calories >=
                          CALORIE_TARGET
                            ? "Objectif atteint"
                            : `${CALORIE_TARGET -
                                day.calories} kcal restantes`}
                        </Text>
                      </View>
                    ))
                ) : (
                  <Text
                    style={styles.evolutionMuted}
                  >
                    Termine une journée pour
                    créer ton premier historique.
                  </Text>
                )}
              </View>

              {/* PROTÉINES */}

              <View style={styles.evolutionCard}>
                <Text
                  style={styles.evolutionCardTitle}
                >
                  💪 Protéines
                </Text>

                <Text
                  style={styles.bigEvolutionValue}
                >
                  {averageProtein || consumedProtein}{" "}
                  g
                </Text>

                <Text
                  style={styles.evolutionMuted}
                >
                  Moyenne des journées terminées
                </Text>

                <View
                  style={styles.goalLine}
                >
                  <Text
                    style={styles.goalText}
                  >
                    Objectif
                  </Text>

                  <Text
                    style={styles.goalText}
                  >
                    {PROTEIN_TARGET} g
                  </Text>
                </View>

                {sortedHistory.length > 0 ? (
                  sortedHistory
                    .slice(0, 7)
                    .map((day) => (
                      <View
                        style={styles.historyRow}
                        key={`protein-${day.id}`}
                      >
                        <View>
                          <Text
                            style={
                              styles.historyDate
                            }
                          >
                            {formatDate(
                              day.date
                            )}
                          </Text>

                          <Text
                            style={
                              styles.historyWeight
                            }
                          >
                            {day.protein} g
                          </Text>
                        </View>

                        <Text
                          style={
                            day.protein >=
                            PROTEIN_TARGET
                              ? styles.good
                              : styles.warning
                          }
                        >
                          {day.protein >=
                          PROTEIN_TARGET
                            ? "Objectif atteint"
                            : `${PROTEIN_TARGET -
                                day.protein} g restantes`}
                        </Text>
                      </View>
                    ))
                ) : (
                  <Text
                    style={styles.evolutionMuted}
                  >
                    Aucun historique de protéines
                    pour le moment.
                  </Text>
                )}
              </View>

              {/* ENTRAÎNEMENT */}

              <View style={styles.evolutionCard}>
                <Text
                  style={styles.evolutionCardTitle}
                >
                  🏋️ Entraînement
                </Text>

                <Text
                  style={styles.bigEvolutionValue}
                >
                  {totalWorkouts}
                </Text>

                <Text
                  style={styles.evolutionMuted}
                >
                  séances enregistrées
                </Text>

                {sortedHistory.length > 0 ? (
                  sortedHistory
                    .slice(0, 7)
                    .map((day) => (
                      <View
                        style={styles.historyRow}
                        key={`workout-${day.id}`}
                      >
                        <View>
                          <Text
                            style={
                              styles.historyDate
                            }
                          >
                            {formatDate(
                              day.date
                            )}
                          </Text>

                          <Text
                            style={
                              styles.historyWeight
                            }
                          >
                            {day.workouts.length}{" "}
                            séance
                            {day.workouts.length > 1
                              ? "s"
                              : ""}
                          </Text>
                        </View>

                        <Text
                          style={styles.good}
                        >
                          🔥 {day.burned} kcal
                        </Text>
                      </View>
                    ))
                ) : (
                  <Text
                    style={styles.evolutionMuted}
                  >
                    Aucune séance archivée.
                  </Text>
                )}
              </View>

              {/* RÉSUMÉ */}

              <View style={styles.summaryCard}>
                <Text
                  style={styles.summaryTitle}
                >
                  🎯 Ton bilan
                </Text>

                <Text
                  style={styles.summaryText}
                >
                  Poids actuel :{" "}
                  {currentWeight.toFixed(1)} kg
                </Text>

                <Text
                  style={styles.summaryText}
                >
                  Progression :{" "}
                  {Math.round(
                    progress * 100
                  )}
                  %
                </Text>

                <Text
                  style={styles.summaryText}
                >
                  Moyenne calories :{" "}
                  {averageCalories ||
                    consumedCalories}{" "}
                  kcal/j
                </Text>

                <Text
                  style={styles.summaryText}
                >
                  Moyenne protéines :{" "}
                  {averageProtein ||
                    consumedProtein}{" "}
                  g/j
                </Text>

                <Text
                  style={styles.summaryText}
                >
                  Journées enregistrées :{" "}
                  {history.length}
                </Text>
              </View>
            </ScrollView>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#F5F6F8",
  },

  container: {
    padding: 20,
    paddingBottom: 60,
  },

  logo: {
    fontSize: 40,
    fontWeight: "900",
    color: "#111827",
    letterSpacing: -2,
  },

  subtitle: {
    fontSize: 17,
    color: "#64748B",
    marginBottom: 22,
  },

  hero: {
    backgroundColor: "#111827",
    borderRadius: 28,
    padding: 28,
    marginBottom: 14,
  },

  heroLabel: {
    color: "#CBD5E1",
    fontSize: 16,
  },

  heroWeight: {
    color: "#FFFFFF",
    fontSize: 58,
    lineHeight: 64,
    fontWeight: "900",
    marginTop: 5,
  },

  heroSub: {
    color: "#94A3B8",
    fontSize: 15,
    marginBottom: 18,
  },

  track: {
    height: 12,
    backgroundColor: "#334155",
    borderRadius: 20,
    overflow: "hidden",
  },

  fill: {
    height: "100%",
    backgroundColor: "#FFFFFF",
  },

  weightLine: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
    marginTop: 12,
  },

  weightProgress: {
    color: "#CBD5E1",
    marginTop: 5,
    fontSize: 14,
  },

  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },

  statCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 18,
  },

  emoji: {
    fontSize: 25,
    marginBottom: 8,
  },

  label: {
    color: "#64748B",
    fontSize: 15,
  },

  value: {
    color: "#111827",
    fontSize: 31,
    fontWeight: "900",
    marginTop: 3,
  },

  target: {
    color: "#64748B",
    fontSize: 14,
    fontWeight: "800",
  },

  remaining: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 20,
    flexDirection: "row",
    justifyContent: "space-between",
  },

  remainingValue: {
    color: "#111827",
    fontSize: 27,
    fontWeight: "900",
    marginTop: 4,
  },

  burned: {
    backgroundColor: "#FFF7ED",
    borderRadius: 16,
    padding: 13,
    marginTop: 12,
  },

  burnedText: {
    color: "#C2410C",
    fontWeight: "800",
  },

  comparison: {
    backgroundColor: "#EEF2FF",
    borderRadius: 20,
    padding: 18,
    marginTop: 12,
  },

  comparisonTitle: {
    color: "#1E1B4B",
    fontSize: 17,
    fontWeight: "900",
    marginBottom: 8,
  },

  comparisonText: {
    color: "#3730A3",
    fontSize: 15,
    fontWeight: "700",
    marginTop: 4,
  },

  section: {
    color: "#111827",
    fontSize: 29,
    fontWeight: "900",
    marginTop: 26,
    marginBottom: 12,
  },

  action: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 18,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
  },

  actionEmoji: {
    fontSize: 29,
    width: 48,
    textAlign: "center",
  },

  actionText: {
    flex: 1,
    marginLeft: 10,
  },

  actionTitle: {
    color: "#111827",
    fontSize: 19,
    fontWeight: "900",
  },

  actionSub: {
    color: "#64748B",
    fontSize: 14,
    marginTop: 3,
  },

  arrow: {
    color: "#94A3B8",
    fontSize: 35,
  },

  evolutionButton: {
    backgroundColor: "#E8EDF5",
    borderRadius: 22,
    padding: 19,
    marginTop: 2,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
  },

  evolutionTitle: {
    color: "#111827",
    fontSize: 19,
    fontWeight: "900",
  },

  evolutionSub: {
    color: "#64748B",
    marginTop: 4,
  },

  finishButton: {
    backgroundColor: "#111827",
    borderRadius: 20,
    padding: 18,
    marginTop: 4,
  },

  finishText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "900",
    textAlign: "center",
  },

  finishSub: {
    color: "#CBD5E1",
    textAlign: "center",
    marginTop: 4,
  },

  empty: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
  },

  emptyTitle: {
    color: "#111827",
    fontSize: 17,
    fontWeight: "800",
  },

  row: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 16,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
  },

  rowText: {
    flex: 1,
  },

  rowTitle: {
    color: "#111827",
    fontSize: 17,
    fontWeight: "800",
  },

  rowSub: {
    color: "#64748B",
    marginTop: 4,
  },

  delete: {
    color: "#EF4444",
    fontSize: 30,
    paddingLeft: 12,
  },

  activity: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 18,
  },

  activityHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    paddingBottom: 13,
  },

  activityTitle: {
    color: "#111827",
    fontSize: 22,
    fontWeight: "900",
  },

  workoutRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 15,
    gap: 10,
  },

  deleteWorkout: {
    backgroundColor: "#FEE2E2",
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 10,
  },

  deleteWorkoutText: {
    color: "#B91C1C",
    fontWeight: "800",
    fontSize: 12,
  },

  memory: {
    backgroundColor: "#111827",
    borderRadius: 22,
    padding: 20,
    marginTop: 24,
  },

  memoryTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "900",
    marginBottom: 8,
  },

  memoryText: {
    color: "#CBD5E1",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },

  keyboardContainer: {
    flex: 1,
  },

  overlay: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.48)",
    justifyContent: "flex-end",
  },

  centerOverlay: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.48)",
    justifyContent: "center",
  },

  modal: {
    backgroundColor: "#F5F6F8",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 20,
    paddingBottom: 35,
    maxHeight: "92%",
  },

  smallModal: {
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    padding: 22,
    margin: 20,
  },

  modalTitle: {
    color: "#111827",
    fontSize: 26,
    fontWeight: "900",
    marginBottom: 7,
  },

  modalSub: {
    color: "#64748B",
    fontSize: 15,
    marginBottom: 16,
  },

  choice: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 16,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
  },

  plus: {
    color: "#111827",
    fontSize: 30,
    marginLeft: 10,
  },

  customChoice: {
    backgroundColor: "#E8EDF5",
    borderRadius: 20,
    padding: 17,
    marginBottom: 10,
  },

  customTitle: {
    color: "#111827",
    fontSize: 17,
    fontWeight: "900",
  },

  inputLabel: {
    color: "#334155",
    fontSize: 14,
    fontWeight: "900",
    marginBottom: 6,
  },

  input: {
    backgroundColor: "#F1F5F9",
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 54,
    color: "#111827",
    fontSize: 16,
    marginBottom: 14,
  },

  weightInput: {
    backgroundColor: "#F1F5F9",
    borderRadius: 18,
    height: 70,
    paddingHorizontal: 18,
    color: "#111827",
    fontSize: 28,
    fontWeight: "900",
    textAlign: "center",
    marginBottom: 14,
  },

  buttons: {
    flexDirection: "row",
    gap: 10,
    marginTop: 5,
  },

  secondary: {
    flex: 1,
    backgroundColor: "#E2E8F0",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 54,
  },

  secondaryText: {
    color: "#334155",
    fontWeight: "900",
  },

  primary: {
    flex: 1.5,
    backgroundColor: "#111827",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 54,
  },

  primaryFull: {
    backgroundColor: "#111827",
    borderRadius: 16,
    padding: 17,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 56,
  },

  primaryText: {
    color: "#FFFFFF",
    fontWeight: "900",
    fontSize: 15,
    textAlign: "center",
  },

  cancelLarge: {
    backgroundColor: "#E2E8F0",
    borderRadius: 16,
    padding: 15,
    alignItems: "center",
    marginTop: 10,
  },

  close: {
    backgroundColor: "#E2E8F0",
    borderRadius: 16,
    padding: 15,
    alignItems: "center",
    marginTop: 10,
  },

  closeText: {
    color: "#334155",
    fontWeight: "800",
  },

  types: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },

  type: {
    backgroundColor: "#F1F5F9",
    paddingVertical: 10,
    paddingHorizontal: 13,
    borderRadius: 14,
  },

  typeActive: {
    backgroundColor: "#111827",
  },

  typeText: {
    color: "#475569",
    fontWeight: "800",
  },

  typeTextActive: {
    color: "#FFFFFF",
  },

  preview: {
    backgroundColor: "#ECFDF5",
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },

  previewText: {
    color: "#047857",
    fontWeight: "900",
    textAlign: "center",
  },

  evolutionSafe: {
    flex: 1,
    backgroundColor: "#F5F6F8",
  },

  evolutionModal: {
    flex: 1,
    padding: 20,
  },

  evolutionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },

  evolutionModalTitle: {
    color: "#111827",
    fontSize: 32,
    fontWeight: "900",
  },

  evolutionModalSub: {
    color: "#64748B",
    fontSize: 15,
    marginTop: 3,
  },

  xButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },

  xText: {
    color: "#111827",
    fontSize: 30,
    lineHeight: 32,
  },

  evolutionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 20,
    marginBottom: 14,
  },

  evolutionCardTitle: {
    color: "#111827",
    fontSize: 21,
    fontWeight: "900",
    marginBottom: 8,
  },

  bigEvolutionValue: {
    color: "#111827",
    fontSize: 38,
    fontWeight: "900",
    marginTop: 4,
  },

  evolutionMuted: {
    color: "#64748B",
    fontSize: 14,
    marginTop: 5,
    lineHeight: 20,
  },

  evolutionTrack: {
    height: 10,
    backgroundColor: "#E2E8F0",
    borderRadius: 20,
    overflow: "hidden",
    marginTop: 15,
    marginBottom: 8,
  },

  evolutionFill: {
    height: "100%",
    backgroundColor: "#111827",
  },

  historyTitle: {
    color: "#111827",
    fontSize: 17,
    fontWeight: "900",
    marginTop: 20,
    marginBottom: 8,
  },

  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },

  historyDate: {
    color: "#64748B",
    fontSize: 13,
    fontWeight: "700",
  },

  historyWeight: {
    color: "#111827",
    fontSize: 17,
    fontWeight: "900",
    marginTop: 2,
  },

  historyDifference: {
    color: "#111827",
    fontWeight: "900",
  },

  goalLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 15,
    marginBottom: 5,
  },

  goalText: {
    color: "#334155",
    fontWeight: "800",
  },

  good: {
    color: "#047857",
    fontWeight: "900",
    fontSize: 13,
  },

  warning: {
    color: "#C2410C",
    fontWeight: "900",
    fontSize: 13,
  },

  summaryCard: {
    backgroundColor: "#111827",
    borderRadius: 24,
    padding: 22,
    marginBottom: 20,
  },

  summaryTitle: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "900",
    marginBottom: 12,
  },

  summaryText: {
    color: "#CBD5E1",
    fontSize: 16,
    marginTop: 7,
  },
});