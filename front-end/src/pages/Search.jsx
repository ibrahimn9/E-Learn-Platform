import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import useCurrentUser from "../hooks/useCurrentUser";
import { useSearch } from "../queries";
import QueryState from "../components/ui/QueryState";
import SearchInput from "../components/ui/SearchInput";
import { SkeletonRows } from "../components/ui/Skeleton";
import { formatDuration } from "../utils/format";
import { MIN_SEARCH_LENGTH, searchResultPath } from "../utils/searchLinks";
import { DOCUMENT_TYPES } from "../forms/schemas";

/** "COUR" -> "Lecture"; a type written before the list existed is shown as it is. */
const documentType = (type, t) => {
  const known = DOCUMENT_TYPES.find((item) => item.value === type);
  return known ? t(known.label) : type;
};

const SECTIONS = [
  {
    kind: "module",
    key: "modules",
    title: "Modules",
    name: (item) => item.name,
    detail: (item) => [item.semester, item.description].filter(Boolean).join(" · "),
  },
  {
    kind: "document",
    key: "documents",
    title: "Documents",
    name: (item) => item.title,
    detail: (item, t) =>
      [item.moduleName, item.chapterTitle, documentType(item.type, t)].filter(Boolean).join(" · "),
  },
  {
    kind: "video",
    key: "videos",
    title: "Videos",
    name: (item) => item.title,
    detail: (item) =>
      [
        item.moduleName,
        item.durationSeconds ? formatDuration(item.durationSeconds) : null,
        item.status !== "ready" ? item.status : null,
      ]
        .filter(Boolean)
        .join(" · "),
  },
];

/** Results of a search across the modules, documents and videos the user can open. */
const Search = () => {
  const { t } = useTranslation();
  const { user, role } = useCurrentUser();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const [text, setText] = useState(q);
  useEffect(() => setText(q), [q]);
  const results = useSearch(q);
  const tooShort = q.trim().length < MIN_SEARCH_LENGTH;

  const submit = (event) => {
    event.preventDefault();
    setParams(text.trim() ? { q: text.trim() } : {});
  };

  return (
    <div className="max-w-4xl py-6">
      <h1 className="text-2xl font-bold text-primary mb-4">{t("Search")}</h1>
      <form role="search" onSubmit={submit} className="flex gap-2">
        <SearchInput
          label={t("Search modules, documents and videos")}
          value={text}
          onChange={setText}
          className="flex-1 h-[40px]"
        />
        <button
          type="submit"
          className="px-4 rounded-md bg-blueState text-white font-medium hover:opacity-90"
        >
          {t("Search")}
        </button>
      </form>

      {tooShort ? (
        <p className="mt-6 text-gray">
          {t("Type at least {{number}} characters.", { number: MIN_SEARCH_LENGTH })}
        </p>
      ) : (
        <QueryState
          query={results}
          skeleton={
            <table className="mt-6 w-full">
              <tbody>
                <SkeletonRows rows={4} columns={1} />
              </tbody>
            </table>
          }
          errorText={t("The search failed.")}
          isEmpty={(data) => SECTIONS.every((section) => data[section.key].items.length === 0)}
          empty={
            <p className="mt-6 text-gray" role="status">
              {t("Nothing matches “{{query}}”.", { query: q })}
            </p>
          }
        >
          {(data) => (
            <div className="mt-6 space-y-8">
              {SECTIONS.filter((section) => data[section.key].items.length > 0).map((section) => {
                const { items, more } = data[section.key];
                return (
                  <section key={section.key} aria-labelledby={`search-${section.key}`}>
                    <h2 id={`search-${section.key}`} className="text-lg font-semibold text-primary">
                      {t(section.title)}{" "}
                      <span className="text-sm font-normal text-gray">
                        ({items.length}
                        {more ? "+" : ""})
                      </span>
                    </h2>
                    <ul className="mt-2 bg-surface rounded-md divide-y divide-gray5">
                      {items.map((item) => (
                        <li key={item.id}>
                          <Link
                            to={searchResultPath(section.kind, item, role, user?.id)}
                            className="block px-4 py-3 hover:bg-page focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState"
                          >
                            <span className="block text-primary font-medium">
                              {section.name(item)}
                            </span>
                            <span className="block text-sm text-gray truncate">
                              {section.detail(item, t)}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {more && (
                      <p className="mt-2 text-sm text-gray">
                        {t("Only the first {{number}} are shown: add words to narrow the search.", {
                          number: items.length,
                        })}
                      </p>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </QueryState>
      )}
    </div>
  );
};

export default Search;
