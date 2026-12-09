<?php
// Fixture identities are shared by the authentication and database maintenance tools.
const DEMO_EMAILS = [
  'superadmin@roomease.ph', 'admin@roomease.ph', 'maria@roomease.ph', 'juan@roomease.ph', 'rosa@roomease.ph', 'ramon@roomease.ph',
  'john.reyes@example.com', 'ana.cruz@example.com', 'luis.garcia@example.com', 'carla.m@example.com', 'mark.villanueva@example.com',
  'joy.santiago@example.com', 'paolo.ramos@example.com', 'grace.lim@example.com', 'kevin.tan@example.com', 'liza.navarro@example.com',
  'rico.aquino@example.com', 'bea.flores@example.com', 'jun.castillo@example.com', 'ella.ramirez@example.com', 'nina.torres@example.com',
  'arvin.dizon@example.com', 'mica.reyes@example.com',
];
const DEMO_USERNAMES = ['superadmin', 'admin'];

// SHA-256 fingerprints of the legacy fixture password hashes. An imported account with
// a different email and the original published credential is still a demo account.
const DEMO_HASH_FINGERPRINTS = [
  '8f56ebad5241938386d417c4ff82127856b021aa094a6e1e2d3e73bcbbc72abb',
  '6e9bf9f5b4fb5838b9e67c33dd2d99a169a14f8d9b35f5a1c13ea7a0b9c53039',
  'bef4eb3aea36f8a47a5ad5bf6e3fd18d6f76d64a748c994388679606688deda2',
  '5a2eaa092c4392b38ba45c1bdd365650a5aecfb51f4eab2218ad89c2aba539ba',
];

function is_demo_account(array $account): bool
{
  return !empty($account['is_demo'])
    || in_array(strtolower($account['email'] ?? ''), DEMO_EMAILS, true)
    || in_array(hash('sha256', $account['password_hash'] ?? ''), DEMO_HASH_FINGERPRINTS, true);
}

function production_demo_account(array $account): bool
{
  return is_production() && is_demo_account($account);
}
