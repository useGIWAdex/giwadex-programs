//! GIWAdex Chain Race — one Rust source, deployed on Solana and on Solana Classic. The two chains accept no common
//! program format today (Solana deploys only SBPF v3; Solana Classic only v0–v2), so this source is built twice:
//! `cargo-build-sbf --arch v3` for Solana and `--arch v2` for Solana Classic. One crate, no accounts: the instruction data is [seed: u64 LE][rounds: u16 LE]. The program hashes the seed with
//! SHA-256 `rounds` times (each round hashes the previous digest) and logs what it did and what it cost, so the same
//! input gives the same logs and the same result on both chains.
#![no_std]
#![no_main]

use solana_define_syscall::definitions::{sol_log_, sol_log_64_, sol_log_compute_units_, sol_sha256};

#[inline(always)]
fn log(s: &[u8]) { unsafe { sol_log_(s.as_ptr(), s.len() as u64) } }

const MAX_ROUNDS: u16 = 2_000;

#[no_mangle]
pub unsafe extern "C" fn entrypoint(input: *mut u8) -> u64 {
    // input: [num_accounts u64][...accounts][data_len u64][data][program_id 32]; this program takes no accounts
    if core::ptr::read_unaligned(input as *const u64) != 0 { log(b"race: no accounts expected"); return 1u64 << 32 | 1; }
    let len = core::ptr::read_unaligned(input.add(8) as *const u64) as usize;
    if len != 10 { log(b"race: data must be 10 bytes"); return 1u64 << 32 | 2; }
    let data = core::slice::from_raw_parts(input.add(16), 10);
    let mut seed_b = [0u8; 8]; seed_b.copy_from_slice(&data[0..8]);
    let seed = u64::from_le_bytes(seed_b);
    let rounds = u16::from_le_bytes([data[8], data[9]]);
    if rounds == 0 || rounds > MAX_ROUNDS { log(b"race: rounds must be 1..2000"); return 1u64 << 32 | 3; }

    log(b"GIWAdex Chain Race v1: same source, same input");
    sol_log_64_(seed, rounds as u64, 0, 0, 0);
    sol_log_compute_units_();

    let mut h = [0u8; 32];
    // round 1 hashes the 8 seed bytes, every next round hashes the previous digest
    let first: [u64; 2] = [seed_b.as_ptr() as u64, 8];
    sol_sha256(first.as_ptr() as *const u8, 1, h.as_mut_ptr());
    let mut i = 1u16;
    while i < rounds {
        let prev = h;
        let v: [u64; 2] = [prev.as_ptr() as u64, 32];
        sol_sha256(v.as_ptr() as *const u8, 1, h.as_mut_ptr());
        i += 1;
    }

    sol_log_compute_units_();
    // "result: " + the digest's first 16 bytes in hex
    let mut msg = [0u8; 8 + 32];
    msg[..8].copy_from_slice(b"result: ");
    const HEX: &[u8; 16] = b"0123456789abcdef";
    let mut j = 0;
    while j < 16 { msg[8 + 2 * j] = HEX[(h[j] >> 4) as usize]; msg[9 + 2 * j] = HEX[(h[j] & 15) as usize]; j += 1; }
    log(&msg);
    log(b"race: done");
    0
}

#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! { loop {} }
