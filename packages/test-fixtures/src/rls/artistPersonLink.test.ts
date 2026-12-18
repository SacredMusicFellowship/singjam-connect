import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, expect, it } from "vitest";
import { serviceClient } from "./localSupabase";

let db: SupabaseClient;
const names = ["Wren Halloway", "Odile Marsh", "Pim Castellane"];

beforeAll(() => {
  db = serviceClient();
});

afterAll(async () => {
  await db.from("artists").delete().in("name", names);
  await db.from("people").delete().in("name", names);
});

const personId = async (name: string) => (await db.from("people").select("id").eq("name", name).single()).data!.id;
const linkOf = async (name: string) => (await db.from("artists").select("person_id").eq("name", name).single()).data!.person_id;

it("links a new artist to the songwriter of the same name (migration 301)", async () => {
  await db.from("people").insert({ name: "Wren Halloway" }).throwOnError();
  await db.from("artists").insert({ name: "Wren Halloway" }).throwOnError();
  expect(await linkOf("Wren Halloway")).toBe(await personId("Wren Halloway"));
});

it("links a new songwriter to the artist of the same name", async () => {
  await db.from("artists").insert({ name: "Odile Marsh" }).throwOnError();
  expect(await linkOf("Odile Marsh")).toBeNull();
  await db.from("people").insert({ name: "Odile Marsh" }).throwOnError();
  expect(await linkOf("Odile Marsh")).toBe(await personId("Odile Marsh"));
});

it("leaves a different name unlinked", async () => {
  await db.from("people").insert({ name: "Pim Castellane" }).throwOnError();
  await db.from("artists").insert({ name: "Pim Castellane & the Lamplighters" }).throwOnError();
  expect(await linkOf("Pim Castellane & the Lamplighters")).toBeNull();
  await db.from("artists").delete().eq("name", "Pim Castellane & the Lamplighters");
});
