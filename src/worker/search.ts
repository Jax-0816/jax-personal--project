function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (character) => `\\${character}`);
}

export function buildKnowledgeSearch(rawQuery: string) {
  const query = rawQuery.trim().replace(/["']/g, ' ');
  const likeQuery = `%${escapeLike(rawQuery.trim())}%`;
  return {
    sql: `(knowledge_items.id IN (SELECT item_id FROM knowledge_search WHERE knowledge_search MATCH ?) OR knowledge_items.title LIKE ? ESCAPE '\\' OR knowledge_items.body LIKE ? ESCAPE '\\' OR knowledge_items.summary LIKE ? ESCAPE '\\' OR COALESCE(knowledge_items.source_url, '') LIKE ? ESCAPE '\\' OR EXISTS (
      SELECT 1 FROM item_tags search_item_tags JOIN tags ON tags.id = search_item_tags.tag_id
      WHERE search_item_tags.item_id = knowledge_items.id AND tags.name LIKE ? ESCAPE '\\'
    ))`,
    bindings: [query, likeQuery, likeQuery, likeQuery, likeQuery, likeQuery],
  };
}
