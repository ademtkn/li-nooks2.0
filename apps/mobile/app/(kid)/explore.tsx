import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { EmptyState, Heading, Screen } from "../../src/components/ui";
import { BookGrid } from "../../src/features/reading/book-rail";
import { readingCopy } from "../../src/features/reading/copy";
import { routeBookId } from "../../src/features/reading/flow";
import { mobileApi, useMobileQuery } from "../../src/lib/mobile-api";
import { useSession } from "../../src/store/session";
import { colors } from "../../src/theme";

export default function ExploreScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ categoryId?: string }>();
  const { kid, locale } = useSession();
  const copy = readingCopy(locale);
  const [categoryId, setCategory] = useState<number | null>(routeBookId(params.categoryId));
  const [level, setLevel] = useState<string | null>(null);
  useEffect(() => setCategory(routeBookId(params.categoryId)), [params.categoryId]);
  const categories = useMobileQuery(
    "reading-categories",
    () => mobileApi.categories(),
    Boolean(kid),
  );
  const catalog = useMobileQuery(
    `reading-catalog-${locale}`,
    () => mobileApi.books({ language: locale, perPage: 100 }),
    Boolean(kid),
  );
  const books = useMobileQuery(
    `reading-filter-${locale}-${categoryId}-${level}`,
    () =>
      mobileApi.books({
        language: locale,
        ...(categoryId ? { categoryId } : {}),
        ...(level ? { level } : {}),
        perPage: 100,
      }),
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
  const levels = [...new Set(catalog.data?.map((book) => book.levelCode) ?? [])].sort();
  return (
    <Screen>
      <Heading title={copy.books} subtitle={copy.adventure} />
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/search")}
        style={styles.search}
      >
        <Text style={styles.searchText}>⌕ {copy.searchPlaceholder}</Text>
      </Pressable>
      {levels.length > 0 && (
        <View style={{ gap: 8 }}>
          <Text style={styles.label}>{copy.level}</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.row}
          >
            {[null, ...levels].map((value) => (
              <Pressable
                key={value ?? "all"}
                accessibilityRole="button"
                accessibilityState={{ selected: value === level }}
                onPress={() => setLevel(value)}
                style={[styles.chip, value === level && styles.selected]}
              >
                <Text style={styles.chipText}>{value ?? copy.all}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
      <View style={{ gap: 8 }}>
        <Text style={styles.label}>{copy.categories}</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.row}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: categoryId === null }}
            onPress={() => setCategory(null)}
            style={[styles.chip, categoryId === null && styles.selected]}
          >
            <Text style={styles.chipText}>{copy.all}</Text>
          </Pressable>
          {categories.data?.map((category) => (
            <Pressable
              key={category.id}
              accessibilityRole="button"
              accessibilityState={{ selected: category.id === categoryId }}
              onPress={() => setCategory(category.id)}
              style={[styles.chip, category.id === categoryId && styles.selected]}
            >
              <Text style={styles.chipText}>{category.title[locale] || category.title.en}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      {books.isPending ? (
        <Text style={styles.label}>{copy.loading}</Text>
      ) : books.isError ? (
        <EmptyState
          title={copy.error}
          actionLabel={copy.retry}
          onAction={() => void books.refetch()}
        />
      ) : books.data?.length ? (
        <BookGrid books={books.data} />
      ) : (
        <EmptyState
          title={copy.noResults}
          actionLabel={copy.all}
          onAction={() => {
            setCategory(null);
            setLevel(null);
          }}
        />
      )}
    </Screen>
  );
}
const styles = StyleSheet.create({
  search: { minHeight: 56, borderRadius: 20, backgroundColor: colors.paper, padding: 18 },
  searchText: { color: colors.navy, fontSize: 16 },
  row: { gap: 8 },
  label: { color: colors.textOnDark, fontSize: 17, fontWeight: "800" },
  chip: {
    minHeight: 48,
    minWidth: 56,
    paddingHorizontal: 16,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
    backgroundColor: colors.paper,
  },
  selected: { borderColor: colors.sun },
  chipText: { color: colors.navy, fontWeight: "800" },
});
