//! Generate a gateway keypair for as-built demonstration.
use zylforge_kernel::proof;

fn main() {
    let kp = proof::generate_proof_keypair().expect("keypair generation");
    println!(
        "PKCS8 hex: {}",
        kp.private_pkcs8
            .iter()
            .map(|b| format!("{:02x}", b))
            .collect::<String>()
    );
    println!("Public hex: {}", kp.public_hex);
    std::fs::write(
        "production/w5/demo/gateway-key.hex",
        kp.private_pkcs8
            .iter()
            .map(|b| format!("{:02x}", b))
            .collect::<String>(),
    )
    .unwrap();
    std::fs::write("production/w5/demo/gateway-pub.hex", &kp.public_hex).unwrap();
}
