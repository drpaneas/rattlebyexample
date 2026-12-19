// Run both builds in the directory containing this file, with Rust 1.97.1.
// rustc --edition=2021 -O -C overflow-checks=yes midpoint.rs -o checked && ./checked
// rustc --edition=2021 -O -C overflow-checks=no midpoint.rs -o unchecked && ./unchecked
//
// Each row is an experiment on two indices. No array allocation is needed.
use std::panic;

fn midpoint(low: u32, high: u32) -> u32 {
    (low + high) / 2
}

fn via_gap(low: u32, high: u32) -> u32 {
    low + (high - low) / 2
}

fn separate_halves(low: u32, high: u32) -> u32 {
    low / 2 + high / 2
}

fn advance(low: u32, high: u32) -> u32 {
    low.midpoint(high) + 1
}

fn compare(name: &str, low: u32, high: u32) {
    assert!(low <= high);
    println!("\n{name} low={low} high={high}");

    // Widen before adding to get an independent reference answer.
    let expected = ((u64::from(low) + u64::from(high)) / 2) as u32;
    let gap = via_gap(low, high);
    let library = low.midpoint(high);
    assert_eq!(gap, expected);
    assert_eq!(library, expected);
    println!("  expected={expected} gap={gap} library={library}");

    // Catch only the suspect formula so a panic won't hide the later cases.
    match panic::catch_unwind(|| midpoint(low, high)) {
        Ok(value) => println!("  ordinary={value}"),
        Err(_) => println!("  ordinary=panic"),
    }

    // Can a result satisfy both inequalities and still be the wrong midpoint?
    let weak = low;
    let weak_passes = low <= weak && weak <= high;
    let separate = separate_halves(low, high);
    println!("  weak={weak} weakPasses={weak_passes} separate={separate}");

    // After a too-small probe, compare keeping the probe with skipping it.
    if low < high {
        let keep = low.midpoint(high);
        let next = advance(low, high);
        let progress = low < keep && keep <= high;
        let progresses = low < next && next <= high;
        assert!(progresses);
        println!("  keep={keep} progressesWithoutIncrement={progress}");
        println!("  next={next} progresses={progresses}");
    }
}

fn main() {
    // Preserve the actual panic message and location without a machine-specific thread ID.
    panic::set_hook(Box::new(|info| println!("  {info}")));

    assert_eq!(midpoint(10, 20), 15);
    assert_eq!(midpoint(10, 11), 10);
    println!("Both small assertions passed.");

    for (name, low, high) in [
        ("ten_records", 10, 20),
        ("one_record", 10, 11),
        ("weak_contract", 0, 2),
        ("odd_ends", 11, 15),
        ("odd_gap", 10, 15),
        ("just_below", 2_147_483_642, 2_147_483_652),
        ("first_overflow", 2_147_483_643, 2_147_483_653),
        ("antt_counterexample", 1, u32::MAX),
        ("rattle_counterexample", 2_147_483_648, 2_147_483_648),
        ("four_billion_records", 3_000_000_000, 4_000_000_000),
        ("last_record", 0, 1),
        ("equal_ends", 1, 1),
        ("max_ends", u32::MAX, u32::MAX),
    ] {
        compare(name, low, high);
    }
}
