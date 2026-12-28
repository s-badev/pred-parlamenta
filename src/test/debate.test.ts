import { seated, seatsFrom, toggleSeat } from "@/lib/debate";

describe("трибуните в дебата", () => {
  it("маха избран и освобождава точно неговата трибуна", () => {
    const seats = toggleSeat(seatsFrom(["a", "b", "c"]), "b");
    expect(seats.slots).toEqual(["a", null, "c"]);
    expect(toggleSeat(seats, "d").slots).toEqual(["a", "d", "c"]);
  });

  it("при пълни трибуни новият сменя най-рано избрания", () => {
    let seats = toggleSeat(seatsFrom(["a", "b", "c"]), "d");
    expect(seats.slots).toEqual(["d", "b", "c"]);
    seats = toggleSeat(seats, "e");
    expect(seats.slots).toEqual(["d", "e", "c"]);
    expect(seated(seats)).toHaveLength(3);
  });

  it("не слага един и същ политик на две трибуни", () => {
    expect(seatsFrom(["a", "a"]).slots).toEqual(["a", null, null]);
  });
});
