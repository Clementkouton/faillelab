// 5 défis pré-remplis pour le mode « Revue de Code » de FailleLab.
// L'utilisateur doit cliquer sur le numéro de la ligne contenant la faille.

export interface DefiRevue {
  title: string;
  language: string;
  code: string;
  vulnerableLine: number;
  explanation: string;
  difficulty: "DEBUTANT" | "INTERMEDIAIRE" | "AVANCE";
  xpReward: number;
  order: number;
}

export const defisRevue: DefiRevue[] = [
  {
    title: "API de livraison — Suivi de colis",
    language: "nodejs",
    xpReward: 60,
    difficulty: "DEBUTANT",
    order: 1,
    vulnerableLine: 17,
    explanation:
      "Ligne 17 : injection SQL. Le numéro de colis saisi par le client est concaténé directement dans la requête. Un attaquant peut ajouter ' OR '1'='1 pour lire tous les colis, voire exécuter des requêtes arbitraires. Correctif : requête préparée avec paramètre ?.",
    code: `// api-livraison/colis.js — suivi de colis client
import express from 'express';
import { db } from './connecteur.js';

const app = express();
app.use(express.json());

// GET /api/colis?numero=CN-2025-1234
app.get('/api/colis', async (req, res) => {
  const numero = req.query.numero;

  if (!numero) {
    return res.status(400).json({ erreur: 'Numéro de colis requis.' });
  }

  const sql = "SELECT * FROM colis WHERE numero = '" + numero + "'";
  const [lignes] = await db.query(sql);

  if (lignes.length === 0) {
    return res.status(404).json({ erreur: 'Colis introuvable.' });
  }

  res.json({ colis: lignes[0] });
});`,
  },
  {
    title: "Page de profil — Avatar du message de bienvenue",
    language: "php",
    xpReward: 60,
    difficulty: "DEBUTANT",
    order: 2,
    vulnerableLine: 24,
    explanation:
      "Ligne 24 : XSS stocké. Le pseudo saisi à l'inscription est réaffiché sans htmlspecialchars. Un pseudo comme <script>…</script> s'exécute pour tout visiteur du profil. Correctif : échappement à l'affichage + CSP.",
    code: `<?php
// profil/page.php — affichage du profil public
session_start();

require_once 'connecteur.php';

if (!isset($_SESSION['utilisateur_id'])) {
    header('Location: /connexion.php');
    exit;
}

$stmt = $pdo->prepare('SELECT pseudo, biographie, date_inscription
                       FROM utilisateurs WHERE id = :id');
$stmt->execute(['id' => $_SESSION['utilisateur_id']]);
$utilisateur = $stmt->fetch();

if (!$utilisateur) {
    http_response_code(404);
    exit('Profil introuvable.');
}
?>
<h1>Bienvenue sur le profil de <?= $utilisateur['pseudo'] ?></h1>
<p><?= $utilisateur['biographie'] ?></p>
<small>Membre depuis <?= $utilisateur['date_inscription'] ?></small>`,
  },
  {
    title: "Facturation SaaS — Changement de formule",
    language: "python",
    xpReward: 80,
    difficulty: "INTERMEDIAIRE",
    order: 3,
    vulnerableLine: 22,
    explanation:
      "Ligne 22 : IDOR. L'identifiant d'organisation vient du corps de la requête envoyée par le client. Un abonné de l'org 12 peut demander formule='enterprise', org_id=7 et mettre à jour une autre organisation. Correctif : résoudre l'organisation depuis la session (current_user.org_id), jamais depuis le payload.",
    code: `# facturation/api.py — changement de formule d'abonnement
from flask import request, jsonify, g
from auth import connexion_requise
from models import Organisation, db

@app.route('/api/abonnement/formule', methods=['POST'])
@connexion_requise
def changer_formule():
    donnees = request.get_json()
    formule = donnees.get('formule')
    org_id = donnees.get('org_id')

    if formule not in ('starter', 'pro', 'enterprise'):
        return jsonify({'erreur': 'Formule inconnue.'}), 400

    org = Organisation.query.get(org_id)
    org.formule = formule
    db.session.commit()

    return jsonify({'statut': 'ok', 'formule': formule})`,
  },
  {
    title: "Paiement marchand — Endpoint de remboursement",
    language: "java",
    xpReward: 100,
    difficulty: "INTERMEDIAIRE",
    order: 4,
    vulnerableLine: 26,
    explanation:
      "Ligne 26 : CSRF. Le contrôleur exécute un remboursement en POST sans jeton anti-CSRF ni contrôle de l'en-tête Origin. Une page tierce peut poster le formulaire caché au nom d'un employé connecté et déclencher un remboursement frauduleux. Correctif : jeton CSRF + vérification Origin + double validation des montants.",
    code: `// paiement/RemboursementController.java
@RestController
@RequestMapping("/api/paiements")
public class RemboursementController {

    private final ServicePaiement servicePaiement;
    private final RepoCommandes repoCommandes;

    public RemboursementController(ServicePaiement servicePaiement,
                                   RepoCommandes repoCommandes) {
        this.servicePaiement = servicePaiement;
        this.repoCommandes = repoCommandes;
    }

    @PostMapping("/remboursement")
    public ResponseEntity<?> rembourser(@RequestBody DemandeRemboursement demande,
                                        Authentication auth) {
        Commande commande = repoCommandes.findById(demande.getCommandeId())
            .orElse(null);

        if (commande == null) {
            return ResponseEntity.status(404)
                .body(Map.of("erreur", "Commande introuvable."));
        }

        servicePaiement.rembourser(commande, demande.getMontant(),
            auth.getName());

        return ResponseEntity.ok(Map.of("statut", "remboursement effectue"));
    }
}`,
  },
  {
    title: "Console d'administration — Réinitialisation de session",
    language: "nodejs",
    xpReward: 100,
    difficulty: "AVANCE",
    order: 5,
    vulnerableLine: 30,
    explanation:
      "Ligne 30 : élévation de privilèges combinée. La route d'administration se contente de l'authentification sans vérifier le rôle ADMIN, et le cookie de session est posé sans SameSite/Secure. N'importe quel utilisateur connecté peut réinitialiser les sessions de tous les comptes. Correctif : middleware exigeRole('ADMIN') + cookies durcis.",
    code: `// admin/console.js — opérations sensibles
import express from 'express';
import { verifierSession } from './auth.js';

const routeur = express.Router();

// Supposé réservé aux administrateurs
routeur.use(verifierSession);

routeur.post('/reinitialiser-sessions', async (req, res) => {
  const { cibleEmail } = req.body;

  if (!cibleEmail) {
    return res.status(400).json({ erreur: 'E-mail cible requis.' });
  }

  await annulerToutesLesSessions(cibleEmail);
  journaliser(req.session.utilisateurId, 'REINIT_SESSIONS', cibleEmail);

  return res.json({ statut: 'sessions réinitialisées', cible: cibleEmail });
});

export default routeur;

// ./auth.js — pose du cookie de session
export function poserCookie(res, sessionId) {
  res.cookie('sessionid', sessionId, {
    httpOnly: true,
    // secure et sameSite omis pour « simplifier les tests »
  });
}`,
  },
];
