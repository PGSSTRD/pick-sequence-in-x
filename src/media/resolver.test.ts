import { rewardCandidates } from "./resolver";

describe("reward image resolution", () => {
  it("uses flag_green.svg for the flag target word", () => {
    expect(rewardCandidates("flag")[0]).toBe("./assets/images/flag_green.svg");
  });

  it("uses the target word for ordinary reward images", () => {
    expect(rewardCandidates("dip")[0]).toBe("./assets/images/dip.svg");
  });
});
