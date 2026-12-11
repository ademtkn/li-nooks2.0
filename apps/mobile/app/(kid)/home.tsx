import { useRouter } from "expo-router";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Avatar, EmptyState, Heading, Screen } from "../../src/components/ui";
import { BookRail } from "../../src/features/reading/book-rail";
import { readingCopy } from "../../src/features/reading/copy";
import { mobileApi, useMobileQuery } from "../../src/lib/mobile-api";
import { useSession } from "../../src/store/session";
import { colors } from "../../src/theme";

export default function KidHomeScreen() {
  const router = useRouter();
  const { kid, locale } = useSession();
  const copy = readingCopy(locale);
  const home = useMobileQuery("reading-home", () => mobileApi.home(), Boolean(kid));
  const categories = useMobileQuery(
    "reading-categories",
    () => mobileApi.categories(),
    Boolean(kid),
  );
  const fresh = useMobileQuery(
    `reading-new-${locale}`,
    () => mobileApi.books({ section: "new", language: locale, perPage: 20 }),
    Boolean(kid),
  );
  if (!kid)
    return (
      <Screen>
        <EmptyState
          title={copy.profileRequired}
          actionLabel={copy.chooseProfile}
          onAction={() => router.replace("/profiles")}
        />
      </Screen>
    );
  const sections = home.data?.sections ?? [];
  const continuing = home.data?.continueReading;
  const featured = sections
    .flatMap((section) => section.books)
    .filter((book, index, all) => all.findIndex((entry) => entry.id === book.id) === index)
    .slice(0, 3);
  return (
    <Screen>
      <Heading
        title={`${copy.welcome}, ${kid.name}!`}
        subtitle={copy.adventure}
        action={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={copy.settings}
            onPress={() => router.push("/settings")}
            style={styles.settings}
          >
            <Avatar uri={kid.avatarUrl} name={kid.name} size={48} />
          </Pressable>
        }
      />
      {home.isPending ? (
        <Text accessibilityRole="status" style={styles.light}>
          {copy.loading}
        </Text>
      ) : home.isError ? (
        <EmptyState
          title={copy.error}
          actionLabel={copy.retry}
          onAction={() => void home.refetch()}
        />
      ) : null}
      {continuing && (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(`/book/${continuing.id}`)}
          style={styles.continue}
        >
          <Text style={styles.continueLabel}>{copy.continueReading}</Text>
          <Text style={styles.continueTitle}>{continuing.title} ›</Text>
        </Pressable>
      )}
      {featured.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 16 }}
        >
          {featured.map((book) => (
            <Pressable
              key={book.id}
              accessibilityRole="button"
              accessibilityLabel={`${copy.featured}: ${book.title}`}
              onPress={() => router.push(`/book/${book.id}`)}
              style={styles.banner}
            >
              <Image
                source={{ uri: book.coverUrl }}
                style={StyleSheet.absoluteFill}
                resizeMode="cover"
                accessible={false}
              />
              <View style={styles.bannerLabel}>
                <Text style={styles.bannerEyebrow}>{copy.featured}</Text>
                <Text numberOfLines={2} style={styles.bannerTitle}>
                  {book.title}
                </Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      )}
      <View style={{ gap: 12 }}>
        <Text style={styles.section}>{copy.categories}</Text>
        {categories.isError ? (
          <EmptyState
            title={copy.error}
            actionLabel={copy.retry}
            onAction={() => void categories.refetch()}
          />
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 12 }}
          >
            {(categories.data ?? []).map((category) => (
              <Pressable
                key={category.id}
                accessibilityRole="button"
                onPress={() =>
                  router.push({ pathname: "/explore", params: { categoryId: String(category.id) } })
                }
                style={styles.category}
              >
                {category.iconUrl && (
                  <Image
                    source={{ uri: category.iconUrl }}
                    style={{ width: 40, height: 40 }}
                    accessible={false}
                  />
                )}
                <Text style={styles.categoryTitle}>
                  {category.title[locale] || category.title.en}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}
      </View>
      {sections.map((section) => (
        <BookRail
          key={section.id}
          title={section.title}
          books={section.books}
          onMore={() => router.push("/explore")}
        />
      ))}
      {!sections.some((section) => section.type === "new") && fresh.data && (
        <BookRail title={copy.newBooks} books={fresh.data} onMore={() => router.push("/explore")} />
      )}
      {fresh.isError && !sections.some((section) => section.type === "new") && (
        <EmptyState
          title={copy.error}
          actionLabel={copy.retry}
          onAction={() => void fresh.refetch()}
        />
      )}
      {home.isSuccess && fresh.isSuccess && !featured.length && !fresh.data.length && (
        <EmptyState
          title={copy.emptyBooks}
          actionLabel={copy.searchButton}
          onAction={() => router.push("/search")}
        />
      )}
    </Screen>
  );
}
const styles = StyleSheet.create({
  light: { color: colors.textOnDark },
  settings: { minWidth: 48, minHeight: 48 },
  section: { color: colors.textOnDark, fontSize: 23, fontWeight: "800" },
  banner: {
    width: 300,
    height: 206,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: colors.navy,
    justifyContent: "flex-end",
  },
  bannerLabel: { backgroundColor: "rgba(10,35,67,0.86)", padding: 16, gap: 4 },
  bannerEyebrow: { color: colors.sun, fontSize: 12, fontWeight: "800" },
  bannerTitle: { color: colors.textOnDark, fontSize: 21, fontWeight: "800" },
  continue: { borderRadius: 20, padding: 20, gap: 8, backgroundColor: colors.paper, minHeight: 96 },
  continueLabel: { color: colors.muted, fontSize: 14 },
  continueTitle: { color: colors.navy, fontSize: 21, fontWeight: "800" },
  category: {
    minWidth: 100,
    maxWidth: 170,
    minHeight: 88,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.paper,
    borderRadius: 22,
    padding: 16,
    gap: 8,
  },
  categoryTitle: { color: colors.navy, textAlign: "center", fontWeight: "800", fontSize: 14 },
});
