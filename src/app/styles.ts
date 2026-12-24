import { StyleSheet } from "react-native";

export const colors = {
  bg: "#FCF9EE",
  surface: "#FFFFFF",
  surfaceAlt: "#FFD12E",

  redDark: "#6C131C",
  redMid: "#8B1A22",
  redLight: "#F2E5E0",

  yellow: "#FFD12E",
  green: "#52B84B",
  pink: "#8B1A22",
  blue: "#24A8E0",
  ink: "#6C131C",

  textPrimary: "#6C131C",
  textSecondary: "#4E3B3B",

  white: "#FFFFFF",
  border: "#6C131C",
};

export const styles = StyleSheet.create({
  // ==========================================
  // GLOBAL
  // ==========================================

  safeArea: {
    flex: 1,
    backgroundColor: colors.bg,
  },

  screenContainer: {
    flex: 1,
  },

  listContent: {
    paddingBottom: 28,
  },

  pagePadding: {
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 12,
  },

  // ==========================================
  // HEADER
  // ==========================================

  header: {
    height: 100,
    paddingHorizontal: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",

    backgroundColor: colors.bg,

    borderBottomWidth: 2,
    borderBottomColor: colors.ink,
  },

  logoContainer: {
    alignSelf: "stretch",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "flex-start",
    marginTop: 20,
  },

  logoText: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "900",
    color: colors.redDark,
    letterSpacing: -0.5,
  },

  logoAccent: {
    color: colors.redDark,
    fontWeight: "900",
  },

  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.redMid,
    borderWidth: 2,
    borderColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
    marginTop: "20",
  },

  // ==========================================
  // WELCOME
  // ==========================================

  welcomeArea: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
  },

  greetingBubble: {
    alignSelf: "flex-start",
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.redDark,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 10,
  },
  greetingText: { color: colors.redDark, fontWeight: "700", fontSize: 13 },

  eyebrow: {
    fontSize: 10,
    fontWeight: "900",
    color: colors.redMid,
    letterSpacing: 1.8,
    marginBottom: 9,
  },

  heading: {
    fontSize: 31,
    fontWeight: "900",
    color: colors.redDark,
    letterSpacing: -1,
  },

  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 5,
    lineHeight: 21,
  },

  // ==========================================
  // SEARCH
  // ==========================================

  searchRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 27,
  },

  searchBox: {
    flex: 1,
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,

    backgroundColor: colors.surface,

    borderWidth: 2,
    borderColor: colors.ink,
    borderRadius: 10,

    paddingHorizontal: 14,
  },

  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
    height: "100%",
  },

  filterButton: {
    width: 50,
    height: 50,
    borderRadius: 10,
    backgroundColor: colors.redMid,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.ink,
  },

  // ==========================================
  // SECTIONS
  // ==========================================

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
    marginTop: 4,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: colors.redDark,
    letterSpacing: -0.4,
  },

  sectionAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },

  sectionActionText: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.redMid,
  },

  // ==========================================
  // CONTINUE READING
  // ==========================================

  continueCard: {
    flexDirection: "row",
    backgroundColor: colors.yellow,
    borderColor: colors.ink,
    borderWidth: 3,
    borderRadius: 10,
    padding: 13,
    gap: 15,
    marginBottom: 29,
    overflow: "hidden",
  },

  continueArtwork: {
    width: 112,
    height: 156,
    borderRadius: 6,
    backgroundColor: colors.blue,
    alignItems: "center",
    justifyContent: "space-around",
    padding: 9,
    borderWidth: 2,
    borderColor: colors.ink,
  },

  comicSticker: {
    position: "absolute",
    top: 54,
    right: -5,
    zIndex: 1,
    backgroundColor: colors.pink,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderWidth: 2,
    borderColor: colors.ink,
    transform: [{ rotate: "-10deg" }],
  },

  comicStickerText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: "900",
  },

  continueVolume: {
    alignSelf: "flex-start",
    color: colors.redDark,
    backgroundColor: colors.yellow,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 5,
    fontSize: 9,
    fontWeight: "900",
    borderWidth: 1,
    borderColor: colors.ink,
  },

  continueCoverTitle: {
    color: colors.white,
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 1,
    textAlign: "center",
  },

  continueInfo: {
    flex: 1,
    justifyContent: "center",
    minWidth: 0,
  },

  continueLabel: {
    color: colors.redMid,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.4,
    marginBottom: 7,
  },

  continueTitle: {
    color: colors.ink,
    fontSize: 21,
    fontWeight: "900",
  },

  continueMeta: {
    color: colors.ink,
    fontSize: 11,
    marginTop: 4,
    marginBottom: 15,
  },

  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 7,
  },

  progressLabel: {
    color: colors.ink,
    fontSize: 10,
  },

  progressValue: {
    color: colors.redDark,
    fontWeight: "900",
    fontSize: 10,
  },

  progressTrack: {
    height: 5,
    backgroundColor: colors.surface,
    borderColor: colors.ink,
    borderWidth: 1,
    borderRadius: 2,
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    backgroundColor: colors.pink,
    borderRadius: 2,
  },

  continueAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 12,
  },

  continueActionText: {
    color: colors.redDark,
    fontSize: 12,
    fontWeight: "900",
  },

  // ==========================================
  // FILTERS
  // ==========================================

  filtersContainer: {
    flexDirection: "row",
    gap: 8,
    paddingBottom: 22,
  },

  filterChip: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 8,
  },

  filterChipActive: {
    backgroundColor: colors.pink,
    borderColor: colors.ink,
  },

  filterChipText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "700",
  },

  filterChipTextActive: {
    color: colors.white,
  },

  // ==========================================
  // COMIC CARDS
  // ==========================================

  gridRow: {
    paddingHorizontal: 22,
    gap: 14,
    marginBottom: 22,
  },

  comicCard: {
    flex: 1,
    minWidth: 0,
  },

  comicCover: {
    width: "100%",
    aspectRatio: 0.7,
    borderRadius: 5,
    padding: 10,
    justifyContent: "space-between",
    overflow: "hidden",

    borderWidth: 2,
    borderColor: colors.ink,
  },

  coverTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  coverVolume: {
    color: colors.white,
    fontSize: 9,
    fontWeight: "900",
    backgroundColor: "rgba(0,0,0,0.25)",
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 5,
  },

  coverArtwork: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  coverBottom: {
    backgroundColor: "rgba(0,0,0,0.30)",
    padding: 8,
    borderRadius: 7,
  },

  coverTitle: {
    color: colors.white,
    fontSize: 13,
    fontWeight: "900",
    textAlign: "center",
    letterSpacing: 0.5,
  },

  comicInfo: { paddingTop: 9 },
  featureCard: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    marginBottom: 26,
    gap: 14,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  featureCover: {
    width: 96,
    height: 132,
    borderRadius: 14,
    backgroundColor: colors.bg,
  },
  featureInfo: {
    flex: 1,
    justifyContent: "space-between",
    minWidth: 0,
    paddingVertical: 2,
  },
  featureEyebrow: {
    color: colors.redMid,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
  },
  featureTitle: {
    color: colors.redDark,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: "800",
    marginTop: 4,
  },
  featureMeta: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  featureAction: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.redMid,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginTop: 8,
  },
  featureActionText: { color: colors.white, fontWeight: "800", fontSize: 12 },
  comicTitle: {
    fontSize: 13,
    fontWeight: "900",
    color: colors.redDark,
  },

  comicMeta: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 4,
  },

  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  comicStatus: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: "700",
  },

  // ==========================================
  // EMPTY STATE
  // ==========================================

  emptyState: {
    alignItems: "center",
    paddingHorizontal: 30,
    paddingVertical: 60,
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: colors.redDark,
    marginTop: 15,
  },

  emptyDescription: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 6,
    textAlign: "center",
  },

  // ==========================================
  // IMPORT
  // ==========================================

  importCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: colors.ink,
    padding: 25,
    alignItems: "center",
    marginTop: 15,
  },

  importIcon: {
    width: 75,
    height: 75,
    borderRadius: 22,
    backgroundColor: colors.redLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },

  importTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: colors.redDark,
    textAlign: "center",
  },

  importDescription: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 21,
    textAlign: "center",
    marginTop: 10,
    marginBottom: 22,
  },

  importButton: {
    backgroundColor: colors.redDark,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    width: "100%",
  },

  importButtonText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: "900",
  },

  importFormats: {
    color: colors.textSecondary,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
    marginTop: 24,
    marginBottom: 12,
  },

  formatRow: {
    flexDirection: "row",
    gap: 8,
  },

  formatBadge: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: 7,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },

  formatText: {
    color: colors.redDark,
    fontSize: 10,
    fontWeight: "900",
  },

  // ==========================================
  // PROFILE
  // ==========================================

  profileCard: {
    backgroundColor: colors.surface,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: colors.ink,
    padding: 22,
    alignItems: "center",
    marginTop: 14,
    marginBottom: 18,
  },

  profileAvatar: {
    width: 85,
    height: 85,
    borderRadius: 43,
    backgroundColor: colors.redDark,
    alignItems: "center",
    justifyContent: "center",
  },

  profileName: {
    fontSize: 21,
    fontWeight: "900",
    color: colors.redDark,
    marginTop: 13,
  },

  profileDescription: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },

  profileDivider: {
    height: 1,
    backgroundColor: colors.border,
    width: "100%",
    marginVertical: 22,
  },

  inputLabel: {
    color: colors.redDark,
    fontWeight: "900",
    fontSize: 12,
    alignSelf: "flex-start",
    marginBottom: 8,
  },

  profileInput: {
    width: "100%",
    height: 48,
    backgroundColor: colors.bg,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.ink,
    paddingHorizontal: 13,
    color: colors.textPrimary,
    fontSize: 14,
  },

  profileOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    padding: 17,
    backgroundColor: colors.surface,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: colors.ink,
    marginBottom: 10,
  },

  profileOptionText: {
    flex: 1,
    color: colors.redDark,
    fontSize: 13,
    fontWeight: "800",
  },

  // ==========================================
  // MODAL
  // ==========================================

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(30,10,12,0.55)",
    justifyContent: "center",
    padding: 25,
  },

  modalContent: {
    backgroundColor: colors.surface,
    borderRadius: 19,
    padding: 22,
  },

  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },

  modalTitle: {
    fontSize: 19,
    fontWeight: "900",
    color: colors.redDark,
  },

  modalOption: {
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  modalOptionText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: "700",
  },

  modalOptionSelected: {
    color: colors.redDark,
    fontWeight: "900",
  },

  selectedIndicator: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.redMid,
  },

  // ==========================================
  // BOTTOM NAVIGATION
  // ==========================================

  tabBar: {
    height: 69,
    backgroundColor: colors.surface,
    borderTopWidth: 2,
    borderTopColor: colors.ink,
    flexDirection: "row",
    borderRadius: 5,
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 8,
  },

  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 5,
    gap: 4,
  },

  tabIconContainer: {
    width: 48,
    height: 31,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
  },

  tabIconContainerActive: {
    backgroundColor: colors.redDark,
    borderRadius: 8,
  },

  tabLabel: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: "700",
  },

  tabLabelActive: {
    color: colors.redDark,
    fontWeight: "900",
  },

  comicCoverFrame: { position: "relative", marginBottom: 8 },
  statusBadge: {
    position: "absolute",
    left: 6,
    bottom: 6,
    backgroundColor: colors.yellow,
    borderWidth: 1,
    borderColor: colors.redDark,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusBadgeText: { color: colors.redDark, fontSize: 10, fontWeight: "800" },
  recentHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  recentList: { gap: 12, paddingBottom: 8 },
  recentCard: { width: 150 },
  addMiniButton: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.yellow,
    borderWidth: 1.5,
    borderColor: colors.redDark,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
});
