import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Button, Card, EmptyState, Field, Heading, Screen } from "../../src/components/ui";
import { BookGrid } from "../../src/features/reading/book-rail";
import { readingCopy } from "../../src/features/reading/copy";
import { mobileApi, useMobileQuery } from "../../src/lib/mobile-api";
import { useSession } from "../../src/store/session";
import { colors } from "../../src/theme";

export default function SearchScreen() {
  const router = useRouter();
  const { kid, locale } = useSession();
  const copy = readingCopy(locale);
  const [value, setValue] = useState("");
  const [query, setQuery] = useState("");
  const results = useMobileQuery(
    `reading-search-${query}`,
    () => mobileApi.search(query),
    Boolean(kid && query),
  );
  const categories = useMobileQuery(
    "reading-categories",
    () => mobileApi.categories(),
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
  return (
    <Screen>
      <Heading title={copy.search} subtitle={copy.searchHint} />
      <Card>
        <Field
          label={copy.searchLabel}
          placeholder={copy.searchPlaceholder}
          value={value}
          onChangeText={setValue}
          maxLength={120}
          returnKeyType="search"
          onSubmitEditing={() => setQuery(value.trim())}
          autoCorrect={false}
        />
        <Button
          label={copy.searchButton}
          onPress={() => setQuery(value.trim())}
          disabled={!value.trim()}
        />
      </Card>
      {!query ? (
        <Text style={styles.title}>{copy.emptyQuery}</Text>
      ) : results.isPending ? (
        <Text style={styles.title}>{copy.loading}</Text>
      ) : results.isError ? (
        <EmptyState
          title={copy.error}
          actionLabel={copy.retry}
          onAction={() => void results.refetch()}
        />
      ) : results.data?.books.length ? (
        <BookGrid books={results.data.books} />
      ) : (
        <EmptyState title={copy.noResults} />
      )}
      <Text style={styles.title}>{copy.categories}</Text>
      <View style={styles.tags}>
        {(query ? (results.data?.categories ?? []) : (categories.data ?? [])).map((category) => (
          <Pressable
            key={category.id}
            accessibilityRole="button"
            onPress={() =>
              router.push({ pathname: "/explore", params: { categoryId: String(category.id) } })
            }
            style={styles.tag}
          >
            <Text style={styles.tagText}>{category.title[locale] || category.title.en}</Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
const styles = StyleSheet.create({
  title: { fontSize: 21, fontWeight: "800", color: colors.textOnDark },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  tag: {
    backgroundColor: colors.paper,
    borderRadius: 20,
    minHeight: 52,
    paddingHorizontal: 20,
    justifyContent: "center",
  },
  tagText: { color: colors.navy, fontWeight: "800", fontSize: 15 },
});
