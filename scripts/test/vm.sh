#!/bin/bash
# =============================================================================
# Ein gemieteter Server als VM, fuer die Abnahmen von aussen (J69, J72)
# =============================================================================
# Wird mit `source` geladen (mietserver-vm.sh, haertung-vm.sh). Braucht root, KVM
# und qemu; der Laeufer steht im selben Netz und ist die zweite Adresse.
#
# Vorher setzbar: VM_KERNE, VM_MB, VM_UBUNTU (noble, jammy), VM_CLOUD (weitere
# Zeilen cloud-config), VM_SSH_PORT.
# =============================================================================
[ "$(id -u)" -eq 0 ] || { echo "Das braucht root." >&2; exit 2; }
[ -e /dev/kvm ] || { echo "Dieser Laeufer hat kein KVM." >&2; exit 2; }

V4=203.0.113.10; V6=2001:db8:69::10
T="$(mktemp -d)"
QEMU_PID=''
rot=0
pruefe() {
  if [ "$2" = ja ]; then printf 'gruen  %s%s\n' "$1" "${3:+  ($3)}"
  else rot=$((rot + 1)); printf 'ROT    %s%s\n' "$1" "${3:+  ($3)}"; fi
}
ja() { if "$@" >/dev/null 2>&1; then echo ja; else echo nein; fi; }
nicht() { if [ "$1" = ja ]; then echo nein; else echo ja; fi; }
abschnitt() { printf '\n== %s ==\n' "$1"; }
vm_aufraeumen() {
  if [ -n "$QEMU_PID" ]; then kill "$QEMU_PID" 2>/dev/null; fi
  ip link del mietnetz 2>/dev/null; ip link del mietkarte 2>/dev/null
  rm -rf "$T"
}
trap vm_aufraeumen EXIT

ssh-keygen -q -t ed25519 -N '' -f "$T/schluessel"
SSH=(ssh -i "$T/schluessel" -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o LogLevel=ERROR
  -o ConnectTimeout=5 -o ServerAliveInterval=15 -o ServerAliveCountMax=8)
als_root() { "${SSH[@]}" "root@$V4" "$@" </dev/null; }
als_kunde() { "${SSH[@]}" -p "${VM_SSH_PORT:-22}" "arasul@$V4" "$@" </dev/null; }

vm_warten() { # <root|kunde> [alte kennung]: bis die VM antwortet, nach einem Neustart mit anderer Kennung
  local neu frist=$((SECONDS + 300))
  while [ "$SECONDS" -lt "$frist" ]; do
    neu="$("als_$1" cat /proc/sys/kernel/random/boot_id 2>/dev/null)"
    if [ -n "$neu" ] && [ "$neu" != "${2:-}" ]; then return 0; fi
    # Langsam: `ufw limit` weist ab der sechsten Verbindung in 30 s ab und zaehlt
    # die abgewiesenen mit. Wer alle drei Sekunden klopft, kommt nie mehr herein.
    sleep 8
  done
  echo "Die VM antwortet nicht:"; tail -60 "$T/konsole"; rot=$((rot + 1)); return 1
}

vm_starten() {
  local bild quelle ubuntu="${VM_UBUNTU:-noble}"
  ip link add mietnetz type bridge
  ip addr add 203.0.113.1/24 dev mietnetz
  ip -6 addr add 2001:db8:69::1/64 dev mietnetz nodad
  ip tuntap add mietkarte mode tap
  ip link set mietkarte master mietnetz up; ip link set mietnetz up
  sysctl -qw net.ipv4.ip_forward=1
  iptables -I FORWARD -i mietnetz -j ACCEPT; iptables -I FORWARD -o mietnetz -j ACCEPT
  iptables -t nat -A POSTROUTING -s 203.0.113.0/24 ! -d 203.0.113.0/24 -j MASQUERADE

  case "$ubuntu" in noble) bild=24.04 ;; jammy) bild=22.04 ;; *) echo "Kein Abbild fuer $ubuntu" >&2; exit 2 ;; esac
  bild="ubuntu-${bild}-server-cloudimg-amd64.img"
  quelle="https://cloud-images.ubuntu.com/releases/${ubuntu}/release"
  curl -fsSL --retry 3 -o "$T/$bild" "$quelle/$bild" && curl -fsSL --retry 3 -o "$T/summen" "$quelle/SHA256SUMS"
  (cd "$T" && grep -F "$bild" summen | sha256sum -c -) || { echo "Das Abbild von Ubuntu stimmt nicht."; exit 1; }
  qemu-img create -q -f qcow2 -b "$T/$bild" -F qcow2 "$T/platte.qcow2" 60G

  cat > "$T/user-data" <<YAML
#cloud-config
hostname: mietserver
disable_root: false
users:
  - name: root
    ssh_authorized_keys: ["$(cat "$T/schluessel.pub")"]
package_update: true
${VM_CLOUD:-}
YAML
  cat > "$T/network-config" <<YAML
version: 2
ethernets:
  karte:
    match: {name: "en*"}
    addresses: [$V4/24, "$V6/64"]
    routes: [{to: default, via: 203.0.113.1}]
    nameservers: {addresses: [1.1.1.1, 8.8.8.8]}
YAML
  printf 'instance-id: mietserver\n' > "$T/meta-data"
  cloud-localds --network-config="$T/network-config" "$T/saat.img" "$T/user-data" "$T/meta-data"
  qemu-system-x86_64 -enable-kvm -cpu host -smp "${VM_KERNE:-2}" -m "${VM_MB:-4096}" -display none -serial "file:$T/konsole" \
    -drive "file=$T/platte.qcow2,if=virtio,discard=unmap" -drive "file=$T/saat.img,if=virtio,format=raw" \
    -netdev tap,id=n,ifname=mietkarte,script=no,downscript=no -device virtio-net-pci,netdev=n &
  QEMU_PID=$!
  vm_warten root || return 1
  als_root 'cloud-init status --wait' || true
}
