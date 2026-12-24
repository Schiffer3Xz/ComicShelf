import * as RNFS from "@dr.pogodin/react-native-fs";
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
} from "@gorhom/bottom-sheet";
import Constants from "expo-constants";
import * as DocumentPicker from "expo-document-picker";
import { NavigationBar } from "expo-navigation-bar";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  Share,
  StatusBar,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useSharedValue } from "react-native-reanimated";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  FolderOpen,
  House,
  Library,
  Minus,
  Plus,
  Plus as PlusIcon,
  RotateCcw,
  Search,
  Settings,
  Share2,
  SlidersHorizontal,
  Trash2,
  Upload,
  UserRound,
  X,
} from "lucide-react-native";

import { extrairCBR, type ComicPage } from "../lib/cbr";
import { colors, styles } from "./styles";

// ==========================================
// TYPES
// ==========================================

type ComicStatus = "Lendo" | "Concluído" | "Não lido";

type Comic = {
  id: string;
  title: string;
  volume: string;
  meta: string;
  status: ComicStatus;
  pages: ComicPage[];
  lastPage?: number;
  lastReadAt?: number;
};

type Tab = "Início" | "Biblioteca" | "Importar" | "Perfil";

type Filter = "Todos" | "Lendo" | "Concluídos" | "Não lidos";

// ==========================================
// DATA
// ==========================================

const LIBRARY_FILE = `${RNFS.DocumentDirectoryPath}/comicshelf-library.json`;
const USER_NAME_FILE = `${RNFS.DocumentDirectoryPath}/comicshelf-user-name.txt`;

const FILTERS: Filter[] = ["Todos", "Lendo", "Concluídos", "Não lidos"];

const TABS: {
  name: Tab;
  icon: typeof House;
}[] = [
  { name: "Início", icon: House },
  { name: "Biblioteca", icon: Library },
  { name: "Importar", icon: Upload },
  { name: "Perfil", icon: UserRound },
];

// ==========================================
// HELPERS
// ==========================================

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

// ==========================================
// COMPONENTS
// ==========================================

function Logo() {
  return (
    <View style={styles.logoContainer}>
      <Text style={styles.logoText}>
        Comic<Text style={styles.logoAccent}>Shelf</Text>
      </Text>
    </View>
  );
}

function ComicCard({ comic, onPress }: { comic: Comic; onPress: () => void }) {
  const statusColors: Record<ComicStatus, string> = {
    Lendo: colors.yellow,
    Concluído: colors.green,
    "Não lido": colors.surface,
  };

  return (
    <Pressable style={styles.comicCard} onPress={onPress}>
      <View style={styles.comicCoverFrame}>
        <Image
          source={{ uri: comic.pages[0]?.uri }}
          style={styles.comicCover}
          resizeMode="cover"
        />
        <View style={styles.statusBadge}>
          <Text style={styles.statusBadgeText}>{comic.status}</Text>
        </View>
      </View>

      <View style={styles.comicInfo}>
        <Text style={styles.comicTitle} numberOfLines={1}>
          {comic.title}
        </Text>

        <Text style={styles.comicMeta} numberOfLines={1}>
          {comic.meta}
        </Text>

        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: statusColors[comic.status] },
            ]}
          />

          <Text style={styles.comicStatus}>{comic.status}</Text>
        </View>
      </View>
    </Pressable>
  );
}

function SectionTitle({
  title,
  action,
  onPress,
}: {
  title: string;
  action?: string;
  onPress?: () => void;
}) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>

      {action && (
        <Pressable onPress={onPress} style={styles.sectionAction}>
          <Text style={styles.sectionActionText}>{action}</Text>
          <ChevronRight size={16} color={colors.redMid} />
        </Pressable>
      )}
    </View>
  );
}

function ComicSheetHandle() {
  return (
    <View style={{ alignItems: "center", paddingTop: 10, paddingBottom: 12 }}>
      <View
        style={{
          width: 42,
          height: 5,
          borderRadius: 3,
          backgroundColor: colors.redDark,
          opacity: 0.55,
        }}
      />
    </View>
  );
}

// ==========================================
// MAIN APP
// ==========================================

export default function App() {
  return (
    <SafeAreaProvider>
      <ComicShelfApp />
    </SafeAreaProvider>
  );
}

function ComicShelfApp() {
  const [userName, setUserName] = useState("Leitor");
  const userNameEdited = useRef(false);
  const userNameWriteQueue = useRef(Promise.resolve());

  const [activeTab, setActiveTab] = useState<Tab>("Início");

  const [query, setQuery] = useState("");

  const [activeFilter, setActiveFilter] = useState<Filter>("Todos");

  const [filterVisible, setFilterVisible] = useState(false);

  const [comics, setComics] = useState<Comic[]>([]);
  const [readingComic, setReadingComic] = useState<Comic | null>(null);
  const [readerPage, setReaderPage] = useState(0);
  const [isReading, setIsReading] = useState(false);
  const [pagePickerVisible, setPagePickerVisible] = useState(false);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const bottomSheetRef = useRef<BottomSheet>(null);
  const pendingRemovalRef = useRef<Comic | null>(null);
  const containerLayoutState = useSharedValue({
    height,
    offset: { top: 0, bottom: 0, left: 0, right: 0 },
  });
  useEffect(() => {
    containerLayoutState.value = {
      height,
      offset: { top: 0, bottom: 0, left: 0, right: 0 },
    };
  }, [containerLayoutState, height]);
  const snapPoints = useMemo(
    () => [height * 0.86, height - insets.top],
    [height, insets.top],
  );
  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        pressBehavior="close"
        opacity={0.62}
        style={[props.style, { backgroundColor: "rgba(26,8,10,1)" }]}
      />
    ),
    [],
  );

  const [isImporting, setIsImporting] = useState(false);
  useEffect(() => {
    RNFS.readFile(LIBRARY_FILE, "utf8")
      .then((contents) => setComics(JSON.parse(contents) as Comic[]))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    RNFS.exists(USER_NAME_FILE)
      .then((exists) => (exists ? RNFS.readFile(USER_NAME_FILE, "utf8") : null))
      .then((savedName) => {
        if (savedName !== null && !userNameEdited.current) {
          setUserName(savedName);
        }
      })
      .catch((error) => console.error("Erro ao carregar nome do usuário:", error));
  }, []);

  function updateUserName(name: string) {
    setUserName(name);
    userNameEdited.current = true;
    userNameWriteQueue.current = userNameWriteQueue.current
      .then(() => RNFS.writeFile(USER_NAME_FILE, name, "utf8"))
      .catch((error) => {
        console.error("Erro ao salvar nome do usuário:", error);
      });
  }

  async function saveLibrary(next: Comic[]) {
    setComics(next);
    await RNFS.writeFile(LIBRARY_FILE, JSON.stringify(next), "utf8");
  }

  async function importarCBR() {
    if (
      Constants.executionEnvironment === "storeClient" &&
      Constants.appOwnership === "expo"
    ) {
      Alert.alert(
        "CBR indisponível no Expo Go",
        "Para importar e ler quadrinhos CBR, abra o ComicShelf em uma build de desenvolvimento instalada no celular.",
      );
      return;
    }

    try {
      const escolha = await DocumentPicker.getDocumentAsync({
        type: "*/*",
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (escolha.canceled) return;

      const arquivo = escolha.assets[0];
      const extensao = arquivo.name.split(".").pop()?.toLowerCase();
      if (extensao !== "cbr" && extensao !== "cbz") {
        Alert.alert("Formato não suportado", "Selecione um arquivo .cbr ou .cbz.");
        return;
      }

      setIsImporting(true);
      const paginas = await extrairCBR(arquivo.uri);
      if (paginas.length === 0) {
        Alert.alert(
          "Nenhuma página encontrada",
          "Este CBR não contém imagens compatíveis.",
        );
        return;
      }
      const title = arquivo.name.replace(/\.(cbr|cbz)$/i, "");
      const comic: Comic = {
        id: `${Date.now()}`,
        title,
        volume: extensao.toUpperCase(),
        meta: `${paginas.length} paginas`,
        status: "N\u00e3o lido",
        pages: paginas,
      };
      await saveLibrary([comic, ...comics]);
      setActiveTab("Biblioteca");
    } catch (erro) {
      console.error("Falha na importação do CBR:", erro);
      Alert.alert(
        "Falha na importação",
        "Não foi possível abrir esse arquivo CBR.",
      );
    } finally {
      setIsImporting(false);
    }
  }

  // ==========================================
  // FILTERING
  // ==========================================

  const filteredComics = useMemo(() => {
    return comics.filter((comic) => {
      const search = normalize(query);

      const matchesSearch =
        normalize(comic.title).includes(search) ||
        normalize(comic.meta).includes(search);

      const matchesFilter =
        activeFilter === "Todos" ||
        (activeFilter === "Lendo" && comic.status === "Lendo") ||
        (activeFilter === "Concluídos" && comic.status === "Concluído") ||
        (activeFilter === "Não lidos" && comic.status === "Não lido");

      return matchesSearch && matchesFilter;
    });
  }, [comics, query, activeFilter]);

  // ==========================================
  // SEARCH
  // ==========================================

  function renderSearch() {
    return (
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Search size={19} color={colors.textSecondary} />

          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar na biblioteca..."
            placeholderTextColor={colors.textSecondary}
            style={styles.searchInput}
          />

          {query.length > 0 && (
            <Pressable onPress={() => setQuery("")}>
              <X size={18} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>

        <Pressable
          style={styles.filterButton}
          onPress={() => setFilterVisible(true)}
        >
          <SlidersHorizontal size={20} color={colors.white} />
        </Pressable>
      </View>
    );
  }

  // ==========================================
  // FILTER CHIPS
  // ==========================================

  function renderFilters() {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filtersContainer}
      >
        {FILTERS.map((filter) => {
          const selected = activeFilter === filter;

          return (
            <Pressable
              key={filter}
              onPress={() => setActiveFilter(filter)}
              style={[styles.filterChip, selected && styles.filterChipActive]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  selected && styles.filterChipTextActive,
                ]}
              >
                {filter}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    );
  }

  // ==========================================
  // HOME HEADER
  // ==========================================

  function openComic(comic: Comic) {
    setReaderPage(
      Math.max(0, Math.min(comic.lastPage ?? 0, comic.pages.length - 1)),
    );
    setIsReading(false);
    setPagePickerVisible(false);
    setReadingComic(comic);
  }

  function startReadingComic(comic: Comic) {
    const updatedComic = { ...comic, lastReadAt: Date.now() };
    setReaderPage(
      Math.max(0, Math.min(comic.lastPage ?? 0, comic.pages.length - 1)),
    );
    setPagePickerVisible(false);
    setIsReading(true);
    setReadingComic(updatedComic);
    void saveLibrary(
      comics.map((item) => (item.id === comic.id ? updatedComic : item)),
    );
  }

  async function updateComic(updated: Comic) {
    setReadingComic(updated);
    await saveLibrary(
      comics.map((comic) => (comic.id === updated.id ? updated : comic)),
    );
  }

  function closeComicDetails() {
    if (isReading || !bottomSheetRef.current) {
      finishComicDetailsClose();
      return;
    }
    bottomSheetRef.current.close();
  }

  function finishComicDetailsClose() {
    if (readingComic && isReading) {
      void updateComic({
        ...readingComic,
        lastPage: readerPage,
        lastReadAt: readingComic.lastReadAt ?? Date.now(),
        status:
          readerPage >= readingComic.pages.length - 1 ? "Concluído" : "Lendo",
      });
    }
    setIsReading(false);
    setReadingComic(null);
  }

  function dismissRemovedComic(comic: Comic) {
    void saveLibrary(comics.filter((item) => item.id !== comic.id));
    comic.pages.forEach((page) => {
      void RNFS.unlink(page.path).catch(() => undefined);
    });
    setIsReading(false);
    setReadingComic(null);
  }

  function handleBottomSheetClose() {
    const pendingRemoval = pendingRemovalRef.current;
    if (pendingRemoval) {
      pendingRemovalRef.current = null;
      dismissRemovedComic(pendingRemoval);
      return;
    }
    finishComicDetailsClose();
  }

  function removeComic(comic: Comic) {
    Alert.alert(
      "Remover quadrinho?",
      `“${comic.title}” será removido da sua biblioteca.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Remover",
          style: "destructive",
          onPress: () => {
            pendingRemovalRef.current = comic;
            bottomSheetRef.current?.close();
          },
        },
      ],
    );
  }

  function renderHomeHeader() {
    const recentComic =
      comics
        .filter((comic) => comic.status === "Lendo")
        .sort(
          (first, second) =>
            (second.lastReadAt ?? 0) - (first.lastReadAt ?? 0),
        )[0] ?? comics[0];
    return (
      <View style={styles.pagePadding}>
        <View style={styles.welcomeArea}>
          <View>
            <View style={styles.greetingBubble}>
              <Text style={styles.greetingText}>🤙 Eaí, {userName}!</Text>
            </View>
            <Text style={styles.heading}>Sua biblioteca</Text>
            <Text style={styles.subtitle}>
              Suas historias, sempre com você.
            </Text>
          </View>
        </View>

        {renderSearch()}

        {recentComic && (
          <>
            <SectionTitle title="Continue lendo" />
            <Pressable
              style={styles.featureCard}
              onPress={() => startReadingComic(recentComic)}
            >
              <Image
                source={{ uri: recentComic.pages[0]?.uri }}
                style={styles.featureCover}
                resizeMode="cover"
              />
              <View style={styles.featureInfo}>
                <Text style={styles.featureEyebrow}>NA SUA COLEÇÃO</Text>
                <Text style={styles.featureTitle} numberOfLines={2}>
                  {recentComic.title}
                </Text>
                <Text style={styles.featureMeta}>
                  {recentComic.pages.length} paginas
                </Text>
                <View style={styles.featureAction}>
                  <Text style={styles.featureActionText}>Comecar leitura</Text>
                  <ChevronRight size={17} color={colors.white} />
                </View>
              </View>
            </Pressable>
          </>
        )}

        {/* RECENT COMICS */}

        {renderFilters()}
        <View style={styles.recentHeader}>
          <SectionTitle
            title="Recém adicionados   "
            action="Ver todos"
            onPress={() => setActiveTab("Biblioteca")}
          />
          <Pressable
            style={styles.addMiniButton}
            onPress={() => setActiveTab("Importar")}
          >
            <Plus size={16} color={colors.redDark} />
          </Pressable>
        </View>
        {filteredComics.length === 0 ? (
          <View style={styles.emptyState}>
            <BookOpen size={34} color={colors.textSecondary} />
            <Text style={styles.emptyTitle}>Sua coleção está vazia</Text>
            <Text style={styles.emptyDescription}>
              Importe um CBR para ver suas capas aqui.
            </Text>
          </View>
        ) : (
          <FlatList
            horizontal
            data={filteredComics}
            keyExtractor={(comic) => comic.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.recentList}
            renderItem={({ item }) => (
              <View style={styles.recentCard}>
                <ComicCard comic={item} onPress={() => openComic(item)} />
              </View>
            )}
          />
        )}
      </View>
    );
  }

  // ==========================================
  // LIBRARY HEADER
  // ==========================================

  function renderLibraryHeader() {
    return (
      <View style={styles.pagePadding}>
        <Text style={styles.eyebrow}>SEU ACERVO PESSOAL</Text>

        <Text style={styles.heading}>Biblioteca</Text>

        <Text style={styles.subtitle}>
          {comics.length} histórias na sua coleção.
        </Text>

        {renderSearch()}
        {renderFilters()}

        <SectionTitle title={`${filteredComics.length} quadrinhos`} />
      </View>
    );
  }

  // ==========================================
  // IMPORT SCREEN
  // ==========================================

  function renderImportScreen() {
    return (
      <ScrollView contentContainerStyle={styles.pagePadding}>
        <Text style={styles.eyebrow}>EXPANDA SEU ACERVO</Text>

        <Text style={styles.heading}>Importar</Text>

        <Text style={styles.subtitle}>Suas histórias em um só lugar.</Text>

        <View style={styles.importCard}>
          <View style={styles.importIcon}>
            <FolderOpen size={38} color={colors.redMid} />
          </View>

          <Text style={styles.importTitle}>Adicione seus quadrinhos</Text>

          <Text style={styles.importDescription}>
            Selecione arquivos do seu dispositivo e organize sua coleção dentro
            do ComicShelf.
          </Text>

          <Pressable
            style={[styles.importButton, isImporting && { opacity: 0.7 }]}
            onPress={importarCBR}
            disabled={isImporting}
          >
            {isImporting ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Plus size={19} color={colors.white} />
            )}

            <Text style={styles.importButtonText}>
              {isImporting
                ? "Extraindo quadrinho..."
                : "Selecionar arquivo CBR"}
            </Text>
          </Pressable>

          <Text style={styles.importFormats}>FORMATO CBR SUPORTADO</Text>

          <View style={styles.formatRow}>
            {["CBR"].map((format) => (
              <View key={format} style={styles.formatBadge}>
                <Text style={styles.formatText}>{format}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    );
  }

  // ==========================================
  // PROFILE SCREEN
  // ==========================================

  function renderProfileScreen() {
    return (
      <ScrollView contentContainerStyle={styles.pagePadding}>
        <Text style={styles.eyebrow}>SUA CONTA</Text>

        <Text style={styles.heading}>Perfil</Text>

        <Text style={styles.subtitle}>Personalize sua experiência.</Text>

        <View style={styles.profileCard}>
          <View style={styles.profileAvatar}>
            <UserRound size={38} color={colors.yellow} />
          </View>

          <Text style={styles.profileName}>{userName}</Text>

          <Text style={styles.profileDescription}>Leitor do ComicShelf</Text>

          <View style={styles.profileDivider} />

          <Text style={styles.inputLabel}>Nome de usuário</Text>

          <TextInput
            value={userName}
            onChangeText={updateUserName}
            placeholder="Seu nome"
            placeholderTextColor={colors.textSecondary}
            style={styles.profileInput}
            maxLength={30}
          />
        </View>

        <View style={styles.profileOption}>
          <Settings size={20} color={colors.redDark} />

          <Text style={styles.profileOptionText}>Configurações</Text>

          <ChevronRight size={19} color={colors.textSecondary} />
        </View>

        <View style={styles.profileOption}>
          <BookOpen size={20} color={colors.redDark} />

          <Text style={styles.profileOptionText}>Sobre o ComicShelf</Text>

          <ChevronRight size={19} color={colors.textSecondary} />
        </View>
      </ScrollView>
    );
  }

  // ==========================================
  // TAB NAVIGATION
  // ==========================================

  function renderTabBar() {
    return (
      <View style={styles.tabBar}>
        {TABS.map(({ name, icon: Icon }) => {
          const active = activeTab === name;

          return (
            <Pressable
              key={name}
              onPress={() => setActiveTab(name)}
              style={styles.tabItem}
            >
              <View
                style={[
                  styles.tabIconContainer,
                  active && styles.tabIconContainerActive,
                ]}
              >
                <Icon
                  size={21}
                  color={active ? colors.white : colors.textSecondary}
                  strokeWidth={active ? 2.5 : 2}
                />
              </View>

              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                {name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    );
  }

  // ==========================================
  // FILTER MODAL
  // ==========================================

  function renderFilterModal() {
    return (
      <Modal
        visible={filterVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFilterVisible(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setFilterVisible(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filtrar biblioteca</Text>

              <Pressable onPress={() => setFilterVisible(false)}>
                <X size={22} color={colors.redDark} />
              </Pressable>
            </View>

            {FILTERS.map((filter) => {
              const selected = activeFilter === filter;

              return (
                <Pressable
                  key={filter}
                  style={styles.modalOption}
                  onPress={() => {
                    setActiveFilter(filter);
                    setFilterVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalOptionText,
                      selected && styles.modalOptionSelected,
                    ]}
                  >
                    {filter}
                  </Text>

                  {selected && <View style={styles.selectedIndicator} />}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    );
  }

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <SafeAreaView style={styles.safeArea}>
      {Platform.OS === "android" && <NavigationBar hidden />}
      <StatusBar barStyle="dark-content" />

      <View style={styles.header}>
        <Logo />

        <Pressable
          style={styles.headerAvatar}
          onPress={() => setActiveTab("Perfil")}
        >
          <UserRound size={21} color={colors.white} />
        </Pressable>
      </View>

      {activeTab === "Início" || activeTab === "Biblioteca" ? (
        <FlatList
          key={activeTab}
          keyExtractor={(item) => item.id}
          numColumns={activeTab === "Início" ? 1 : 2}
          data={activeTab === "Início" ? [] : filteredComics}
          ListHeaderComponent={
            activeTab === "Início" ? renderHomeHeader : renderLibraryHeader
          }
          renderItem={({ item }) => (
            <ComicCard comic={item} onPress={() => openComic(item)} />
          )}
          columnWrapperStyle={
            activeTab === "Biblioteca" ? styles.gridRow : undefined
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            activeTab === "Biblioteca" ? (
              <View style={styles.emptyState}>
                <BookOpen size={42} color={colors.textSecondary} />

                <Text style={styles.emptyTitle}>
                  Nenhum quadrinho encontrado
                </Text>

                <Text style={styles.emptyDescription}>
                  Importe um arquivo CBR para iniciar sua colecao.
                </Text>
              </View>
            ) : undefined
          }
        />
      ) : (
        <View style={styles.screenContainer}>
          {activeTab === "Importar" && renderImportScreen()}
          {activeTab === "Perfil" && renderProfileScreen()}
        </View>
      )}

      {renderTabBar()}
      <Modal
        visible={readingComic !== null}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={closeComicDetails}
      >
        <GestureHandlerRootView style={{ flex: 1 }}>
          {readingComic && isReading ? (
            <View style={{ flex: 1, backgroundColor: "#000" }}>
              <StatusBar hidden />
              <Pressable
                onPress={closeComicDetails}
                style={{
                  position: "absolute",
                  zIndex: 2,
                  top: 38,
                  left: 14,
                  padding: 12,
                  borderRadius: 24,
                  backgroundColor: "rgba(0,0,0,0.65)",
                }}
                accessibilityLabel="Fechar leitor"
              >
                <X size={22} color="#fff" />
              </Pressable>
              <FlatList
                key={`${readingComic.id}-reader`}
                horizontal
                pagingEnabled
                initialScrollIndex={readerPage}
                data={readingComic.pages}
                keyExtractor={(page) => page.path}
                getItemLayout={(_, index) => ({
                  length: width,
                  offset: width * index,
                  index,
                })}
                onMomentumScrollEnd={(event) =>
                  setReaderPage(
                    Math.round(event.nativeEvent.contentOffset.x / width),
                  )
                }
                renderItem={({ item }) => (
                  <View style={{ width, height, justifyContent: "center" }}>
                    <Image
                      source={{ uri: item.uri }}
                      style={{ width, height }}
                      resizeMode="contain"
                    />
                  </View>
                )}
              />
              <View
                style={{
                  position: "absolute",
                  bottom: 22,
                  alignSelf: "center",
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 18,
                  backgroundColor: "rgba(0,0,0,0.68)",
                }}
              >
                <Text style={{ color: "#fff", fontWeight: "800" }}>
                  Página {readerPage + 1} de {readingComic.pages.length}
                </Text>
              </View>
            </View>
          ) : readingComic ? (
            <BottomSheet
              ref={bottomSheetRef}
              index={0}
              snapPoints={snapPoints}
              topInset={insets.top}
              bottomInset={0}
              containerLayoutState={containerLayoutState}
              maxDynamicContentSize={height - insets.top}
              enableDynamicSizing={false}
              enablePanDownToClose
              enableContentPanningGesture
              enableHandlePanningGesture
              handleComponent={ComicSheetHandle}
              handleStyle={{ height: 27, paddingTop: 0, paddingBottom: 0 }}
              backgroundStyle={{
                backgroundColor: colors.bg,
                borderTopLeftRadius: 28,
                borderTopRightRadius: 28,
                borderWidth: 2,
                borderBottomWidth: 0,
                borderColor: colors.redDark,
                overflow: "hidden",
              }}
              backdropComponent={renderBackdrop}
              onClose={handleBottomSheetClose}
            >
              <BottomSheetScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                  paddingHorizontal: 18,
                  paddingBottom: 24,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 14,
                  }}
                >
                  <Text
                    style={{
                      color: colors.redDark,
                      fontSize: 20,
                      fontWeight: "900",
                    }}
                  >
                    Detalhes do Quadrinho
                  </Text>
                  <Pressable
                    onPress={closeComicDetails}
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 20,
                      backgroundColor: colors.yellow,
                      borderWidth: 1.5,
                      borderColor: colors.redDark,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <X size={20} color={colors.redDark} />
                  </Pressable>
                </View>

                <View
                  style={{ flexDirection: "row", gap: 14, marginBottom: 14 }}
                >
                  <View
                    style={{
                      width: 104,
                      height: 142,
                      borderRadius: 12,
                      backgroundColor: colors.white,
                      borderWidth: 1.5,
                      borderColor: colors.redDark,
                      overflow: "hidden",
                    }}
                  >
                    <Image
                      source={{ uri: readingComic.pages[0]?.uri }}
                      style={{ width: "100%", height: "100%" }}
                      resizeMode="cover"
                    />
                    <View
                      style={{
                        position: "absolute",
                        left: 5,
                        top: 5,
                        borderRadius: 7,
                        backgroundColor: colors.yellow,
                        paddingHorizontal: 6,
                        paddingVertical: 3,
                      }}
                    >
                      <Text
                        style={{
                          color: colors.redDark,
                          fontSize: 9,
                          fontWeight: "900",
                        }}
                      >
                        CBR
                      </Text>
                    </View>
                    <View
                      style={{
                        position: "absolute",
                        bottom: 5,
                        left: 5,
                        borderRadius: 7,
                        backgroundColor: colors.yellow,
                        paddingHorizontal: 7,
                        paddingVertical: 3,
                      }}
                    >
                      <Text
                        style={{
                          color: colors.redDark,
                          fontSize: 9,
                          fontWeight: "900",
                        }}
                      >
                        {readingComic.status}
                      </Text>
                    </View>
                  </View>
                  <View style={{ flex: 1, justifyContent: "center" }}>
                    <Text
                      style={{
                        color: colors.redDark,
                        fontSize: 20,
                        lineHeight: 24,
                        fontWeight: "900",
                      }}
                      numberOfLines={3}
                    >
                      {readingComic.title}
                    </Text>
                    <Text
                      style={{
                        color: colors.textSecondary,
                        fontSize: 13,
                        marginTop: 6,
                      }}
                    >
                      {readingComic.pages.length} páginas
                    </Text>
                    <Text
                      style={{
                        color: colors.textSecondary,
                        fontSize: 12,
                        marginTop: 5,
                      }}
                    >
                      Arquivo CBR importado
                    </Text>
                  </View>
                </View>

                <View
                  style={{
                    borderWidth: 1.5,
                    borderColor: colors.redDark,
                    borderRadius: 16,
                    backgroundColor: colors.white,
                    padding: 13,
                    marginBottom: 13,
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 7,
                    }}
                  >
                    <BookOpen size={17} color={colors.redDark} />
                    <Text
                      style={{
                        color: colors.redDark,
                        fontSize: 15,
                        fontWeight: "900",
                      }}
                    >
                      Progresso da Leitura
                    </Text>
                  </View>
                  <Text
                    style={{
                      color: colors.textSecondary,
                      fontSize: 12,
                      marginTop: 7,
                    }}
                  >
                    Você parou na página{" "}
                    {Math.min(
                      (readingComic.lastPage ?? 0) + 1,
                      readingComic.pages.length,
                    )}{" "}
                    de {readingComic.pages.length}
                  </Text>
                  <View
                    style={{
                      height: 8,
                      borderRadius: 5,
                      backgroundColor: colors.redDark,
                      marginTop: 9,
                      overflow: "visible",
                    }}
                  >
                    <View
                      style={{
                        width: `${readingComic.pages.length > 1 ? ((readingComic.lastPage ?? 0) / (readingComic.pages.length - 1)) * 100 : 0}%`,
                        height: 8,
                        borderRadius: 5,
                        backgroundColor: colors.yellow,
                      }}
                    />
                  </View>
                  <Text
                    style={{
                      color: colors.redMid,
                      fontSize: 11,
                      fontWeight: "800",
                      marginTop: 10,
                      marginBottom: 6,
                    }}
                  >
                    Escolher página que parei:
                  </Text>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <Pressable
                      disabled={readerPage <= 0}
                      onPress={() =>
                        setReaderPage((page) => Math.max(0, page - 1))
                      }
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 20,
                        backgroundColor: colors.yellow,
                        borderWidth: 1.5,
                        borderColor: colors.redDark,
                        alignItems: "center",
                        justifyContent: "center",
                        opacity: readerPage <= 0 ? 0.45 : 1,
                      }}
                    >
                      <Minus size={17} color={colors.redDark} />
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        setPagePickerVisible((visible) => !visible)
                      }
                      style={{
                        flex: 1,
                        height: 40,
                        borderRadius: 22,
                        borderWidth: 1.5,
                        borderColor: colors.redDark,
                        backgroundColor: colors.bg,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                      }}
                    >
                      <Text
                        style={{
                          color: colors.redDark,
                          fontSize: 12,
                          fontWeight: "800",
                        }}
                      >
                        Pág. {readerPage + 1} / {readingComic.pages.length}
                      </Text>
                      <ChevronDown size={15} color={colors.redDark} />
                    </Pressable>
                    <Pressable
                      disabled={readerPage >= readingComic.pages.length - 1}
                      onPress={() =>
                        setReaderPage((page) =>
                          Math.min(readingComic.pages.length - 1, page + 1),
                        )
                      }
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 20,
                        backgroundColor: colors.yellow,
                        borderWidth: 1.5,
                        borderColor: colors.redDark,
                        alignItems: "center",
                        justifyContent: "center",
                        opacity:
                          readerPage >= readingComic.pages.length - 1
                            ? 0.45
                            : 1,
                      }}
                    >
                      <PlusIcon size={17} color={colors.redDark} />
                    </Pressable>
                  </View>
                  {pagePickerVisible && (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 6, paddingTop: 9 }}
                    >
                      {readingComic.pages.map((page, index) => (
                        <Pressable
                          key={page.path}
                          onPress={() => {
                            setReaderPage(index);
                            setPagePickerVisible(false);
                          }}
                          style={{
                            minWidth: 38,
                            paddingHorizontal: 8,
                            paddingVertical: 7,
                            borderRadius: 9,
                            alignItems: "center",
                            backgroundColor:
                              readerPage === index ? colors.redMid : colors.bg,
                            borderWidth: 1,
                            borderColor: colors.redDark,
                          }}
                        >
                          <Text
                            style={{
                              color:
                                readerPage === index
                                  ? colors.white
                                  : colors.redDark,
                              fontSize: 11,
                              fontWeight: "800",
                            }}
                          >
                            {index + 1}
                          </Text>
                        </Pressable>
                      ))}
                    </ScrollView>
                  )}
                  <Text
                    style={{
                      color: colors.textSecondary,
                      fontSize: 11,
                      textAlign: "center",
                      marginTop: 8,
                    }}
                  >
                    {Math.round(
                      (readerPage /
                        Math.max(1, readingComic.pages.length - 1)) *
                        100,
                    )}
                    % concluído ·{" "}
                    {Math.max(0, readingComic.pages.length - readerPage - 1)}{" "}
                    páginas restantes
                  </Text>
                </View>

                <Pressable
                  onPress={() => startReadingComic(readingComic)}
                  style={{
                    minHeight: 50,
                    borderRadius: 13,
                    backgroundColor: colors.yellow,
                    borderWidth: 1.5,
                    borderColor: colors.redDark,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    marginBottom: 8,
                  }}
                >
                  <BookOpen size={18} color={colors.redDark} />
                  <Text
                    style={{
                      color: colors.redDark,
                      fontSize: 13,
                      fontWeight: "900",
                    }}
                  >
                    CONTINUAR LENDO – Pág. {readerPage + 1}
                  </Text>
                </Pressable>
                <View style={{ flexDirection: "row", gap: 8, marginBottom: 8 }}>
                  <Pressable
                    onPress={() =>
                      updateComic({
                        ...readingComic,
                        status: "Concluído",
                        lastPage: readingComic.pages.length - 1,
                      })
                    }
                    style={{
                      flex: 1,
                      minHeight: 44,
                      borderRadius: 12,
                      backgroundColor: colors.redMid,
                      alignItems: "center",
                      justifyContent: "center",
                      flexDirection: "row",
                      gap: 5,
                      paddingHorizontal: 8,
                    }}
                  >
                    <Check size={16} color={colors.white} />
                    <Text
                      style={{
                        color: colors.white,
                        fontSize: 11,
                        fontWeight: "800",
                      }}
                    >
                      Marcar como Concluído
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setReaderPage(0);
                      updateComic({
                        ...readingComic,
                        status: "Não lido",
                        lastPage: 0,
                      });
                    }}
                    style={{
                      flex: 1,
                      minHeight: 44,
                      borderRadius: 12,
                      backgroundColor: colors.white,
                      borderWidth: 1.5,
                      borderColor: colors.redDark,
                      alignItems: "center",
                      justifyContent: "center",
                      flexDirection: "row",
                      gap: 5,
                      paddingHorizontal: 8,
                    }}
                  >
                    <RotateCcw size={15} color={colors.redDark} />
                    <Text
                      style={{
                        color: colors.redDark,
                        fontSize: 11,
                        fontWeight: "800",
                      }}
                    >
                      Recomeçar do Início
                    </Text>
                  </Pressable>
                </View>
                <View style={{ flexDirection: "row", gap: 7 }}>
                  <Pressable
                    onPress={() => {
                      setReaderPage(0);
                      updateComic({
                        ...readingComic,
                        status: "Não lido",
                        lastPage: 0,
                      });
                    }}
                    style={{
                      flex: 1,
                      minHeight: 54,
                      borderRadius: 11,
                      borderWidth: 1,
                      borderColor: colors.redDark,
                      backgroundColor: colors.white,
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 3,
                    }}
                  >
                    <Trash2 size={16} color={colors.redDark} />
                    <Text
                      style={{
                        color: colors.redDark,
                        fontSize: 9,
                        fontWeight: "700",
                        textAlign: "center",
                      }}
                    >
                      Reiniciar progresso
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => removeComic(readingComic)}
                    style={{
                      flex: 1,
                      minHeight: 54,
                      borderRadius: 11,
                      borderWidth: 1,
                      borderColor: colors.redDark,
                      backgroundColor: colors.white,
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 3,
                    }}
                  >
                    <Trash2 size={16} color={colors.redDark} />
                    <Text
                      style={{
                        color: colors.redDark,
                        fontSize: 9,
                        fontWeight: "700",
                        textAlign: "center",
                      }}
                    >
                      Remover
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      Share.share({
                        message: `Estou lendo ${readingComic.title} no ComicShelf.`,
                      })
                    }
                    style={{
                      flex: 1,
                      minHeight: 54,
                      borderRadius: 11,
                      borderWidth: 1,
                      borderColor: colors.redDark,
                      backgroundColor: colors.white,
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 3,
                    }}
                  >
                    <Share2 size={16} color={colors.redDark} />
                    <Text
                      style={{
                        color: colors.redDark,
                        fontSize: 9,
                        fontWeight: "700",
                        textAlign: "center",
                      }}
                    >
                      Compartilhar
                    </Text>
                  </Pressable>
                </View>
              </BottomSheetScrollView>
            </BottomSheet>
          ) : null}
        </GestureHandlerRootView>
      </Modal>
      {renderFilterModal()}
    </SafeAreaView>
  );
}
