type Response<Row> = { data: Row[] | null; error: { message: string } | null };

// PostgREST builders mutate their URL. Start each cursor request with a fresh builder.
type IdQuery<Row> = PromiseLike<Response<Row>> & {
  order(column: 'id'): IdQuery<Row>;
  limit(size: number): IdQuery<Row>;
  gt(column: 'id', cursor: string): IdQuery<Row>;
};

export async function readAllById<Row extends { id: string }>(
  select: () => IdQuery<Row>,
): Promise<Row[]> {
  const rows: Row[] = [];
  const pageSize = 250;
  let cursor: string | undefined;
  for (;;) {
    let query = select().order('id').limit(pageSize);
    if (cursor) query = query.gt('id', cursor);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    if (!data?.length) return rows;
    rows.push(...data);
    if (data.length < pageSize) return rows;
    cursor = data[data.length - 1].id;
  }
}
