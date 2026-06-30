import { GoverningBody, Member, Organisation, Participant, Sport } from '../models/sport.model';

// Timestamps mirror the mockups so the detail-header strips read realistic.
const CREATED_FOOTBALL = '2025-04-13T23:15:00Z';
const UPDATED_FOOTBALL = '2026-05-12T12:48:00Z';
const CREATED_DEFAULT = '2026-05-10T13:28:00Z';
const ONBOARDED_AT = '2026-05-18T09:00:00Z';

function metaOnboarded(
  createdAt: string = CREATED_DEFAULT,
  updatedAt: string = ONBOARDED_AT,
  onboardedAt: string = ONBOARDED_AT,
) {
  return { onboarded: true, createdAt, updatedAt, onboardedAt };
}

function metaPending(createdAt: string = CREATED_DEFAULT, updatedAt: string = ONBOARDED_AT) {
  return { onboarded: false, createdAt, updatedAt, onboardedAt: null };
}

// ---------------------------------------------------------------------------
// Arsenal FC — Not yet onboarded
// ---------------------------------------------------------------------------
const ARSENAL_MEMBERS: readonly Member[] = [
  { id: 'member-arsenal-22', participantId: 'participant-arsenal', name: 'David Raya', number: 22, role: 'Goalkeeper', photo: null, isActive: true },
  { id: 'member-arsenal-32', participantId: 'participant-arsenal', name: 'Neto', number: 32, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-arsenal-36', participantId: 'participant-arsenal', name: 'Tommy Setford', number: 36, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-arsenal-62', participantId: 'participant-arsenal', name: 'Alexei Rojas', number: 62, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-arsenal-92', participantId: 'participant-arsenal', name: 'Jack Porter', number: 92, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-arsenal-2', participantId: 'participant-arsenal', name: 'William Saliba', number: 2, role: 'Defender', photo: null, isActive: true },
  { id: 'member-arsenal-3', participantId: 'participant-arsenal', name: 'Kieran Tierney', number: 3, role: 'Defender', photo: null, isActive: true },
  { id: 'member-arsenal-4', participantId: 'participant-arsenal', name: 'Ben White', number: 4, role: 'Defender', photo: null, isActive: true },
  { id: 'member-arsenal-6', participantId: 'participant-arsenal', name: 'Gabriel Magalhaes', number: 6, role: 'Defender', photo: null, isActive: true },
  { id: 'member-arsenal-12', participantId: 'participant-arsenal', name: 'Jurrien Timber', number: 12, role: 'Defender', photo: null, isActive: false },
  { id: 'member-arsenal-15', participantId: 'participant-arsenal', name: 'Jakub Kiwior', number: 15, role: 'Defender', photo: null, isActive: false },
  { id: 'member-arsenal-17', participantId: 'participant-arsenal', name: 'Oleksandr Zinchenko', number: 17, role: 'Defender', photo: null, isActive: false },
  { id: 'member-arsenal-18', participantId: 'participant-arsenal', name: 'Takehiro Tomiyasu', number: 18, role: 'Defender', photo: null, isActive: false },
  { id: 'member-arsenal-33', participantId: 'participant-arsenal', name: 'Riccardo Calafiori', number: 33, role: 'Defender', photo: null, isActive: false },
  { id: 'member-arsenal-51', participantId: 'participant-arsenal', name: 'Josh Nichols', number: 51, role: 'Defender', photo: null, isActive: false },
  { id: 'member-arsenal-74', participantId: 'participant-arsenal', name: 'Brayden Clarke', number: 74, role: 'Defender', photo: null, isActive: false },
  { id: 'member-arsenal-20', participantId: 'participant-arsenal', name: 'Nuno Tavares', number: 20, role: 'Defender', photo: null, isActive: false },
  { id: 'member-arsenal-5', participantId: 'participant-arsenal', name: 'Thomas Partey', number: 5, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-arsenal-8', participantId: 'participant-arsenal', name: 'Martin Odegaard', number: 8, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-arsenal-23', participantId: 'participant-arsenal', name: 'Mikel Merino', number: 23, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-arsenal-41', participantId: 'participant-arsenal', name: 'Declan Rice', number: 41, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-arsenal-44', participantId: 'participant-arsenal', name: 'Jimi Gower', number: 44, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-arsenal-45', participantId: 'participant-arsenal', name: 'Jack Henry-Francis', number: 45, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-arsenal-49', participantId: 'participant-arsenal', name: 'Myles Lewis-Skelly', number: 49, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-arsenal-53', participantId: 'participant-arsenal', name: 'Ethan Nwaneri', number: 53, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-arsenal-56', participantId: 'participant-arsenal', name: "Salah-Eddine Oulad M'hand", number: 56, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-arsenal-7', participantId: 'participant-arsenal', name: 'Bukayo Saka', number: 7, role: 'Forward', photo: null, isActive: true },
  { id: 'member-arsenal-9', participantId: 'participant-arsenal', name: 'Gabriel Jesus', number: 9, role: 'Forward', photo: null, isActive: true },
  { id: 'member-arsenal-11', participantId: 'participant-arsenal', name: 'Gabriel Martinelli', number: 11, role: 'Forward', photo: null, isActive: true },
  { id: 'member-arsenal-19', participantId: 'participant-arsenal', name: 'Leandro Trossard', number: 19, role: 'Forward', photo: null, isActive: false },
  { id: 'member-arsenal-29', participantId: 'participant-arsenal', name: 'Kai Havertz', number: 29, role: 'Forward', photo: null, isActive: false },
  { id: 'member-arsenal-30', participantId: 'participant-arsenal', name: 'Raheem Sterling', number: 30, role: 'Forward', photo: null, isActive: false },
  { id: 'member-arsenal-37', participantId: 'participant-arsenal', name: 'Nathan Butler-Oyedeji', number: 37, role: 'Forward', photo: null, isActive: false },
  { id: 'member-arsenal-46', participantId: 'participant-arsenal', name: 'Ismeal Kabia', number: 46, role: 'Forward', photo: null, isActive: false },
];

// ---------------------------------------------------------------------------
// Manchester United — Onboarded 2026-05-19
// ---------------------------------------------------------------------------
const MAN_UTD_MEMBERS: readonly Member[] = [
  { id: 'member-mufc-1', participantId: 'participant-manchester-united', name: 'Altay Bayindir', number: 1, role: 'Goalkeeper', photo: null, isActive: true },
  { id: 'member-mufc-22', participantId: 'participant-manchester-united', name: 'Tom Heaton', number: 22, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-mufc-8-gk', participantId: 'participant-manchester-united', name: 'Senne Lammens', number: 8, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-mufc-2', participantId: 'participant-manchester-united', name: 'Victor Lindelof', number: 2, role: 'Defender', photo: null, isActive: true },
  { id: 'member-mufc-3', participantId: 'participant-manchester-united', name: 'Noussair Mazraoui', number: 3, role: 'Defender', photo: null, isActive: true },
  { id: 'member-mufc-4', participantId: 'participant-manchester-united', name: 'Matthijs de Ligt', number: 4, role: 'Defender', photo: null, isActive: true },
  { id: 'member-mufc-5', participantId: 'participant-manchester-united', name: 'Harry Maguire', number: 5, role: 'Defender', photo: null, isActive: true },
  { id: 'member-mufc-6', participantId: 'participant-manchester-united', name: 'Lisandro Martinez', number: 6, role: 'Defender', photo: null, isActive: false },
  { id: 'member-mufc-13', participantId: 'participant-manchester-united', name: 'Patrick Dorgu', number: 13, role: 'Defender', photo: null, isActive: false },
  { id: 'member-mufc-15', participantId: 'participant-manchester-united', name: 'Leny Yoro', number: 15, role: 'Defender', photo: null, isActive: false },
  { id: 'member-mufc-20', participantId: 'participant-manchester-united', name: 'Diogo Dalot', number: 20, role: 'Defender', photo: null, isActive: false },
  { id: 'member-mufc-23', participantId: 'participant-manchester-united', name: 'Luke Shaw', number: 23, role: 'Defender', photo: null, isActive: false },
  { id: 'member-mufc-26', participantId: 'participant-manchester-united', name: 'Ayden Heaven', number: 26, role: 'Defender', photo: null, isActive: false },
  { id: 'member-mufc-7', participantId: 'participant-manchester-united', name: 'Mason Mount', number: 7, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-mufc-8', participantId: 'participant-manchester-united', name: 'Bruno Fernandes', number: 8, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-mufc-14', participantId: 'participant-manchester-united', name: 'Christian Eriksen', number: 14, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-mufc-18', participantId: 'participant-manchester-united', name: 'Casemiro', number: 18, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-mufc-25', participantId: 'participant-manchester-united', name: 'Manuel Ugarte', number: 25, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-mufc-37', participantId: 'participant-manchester-united', name: 'Kobbie Mainoo', number: 37, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-mufc-42', participantId: 'participant-manchester-united', name: 'Sekou Kone', number: 42, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-mufc-43', participantId: 'participant-manchester-united', name: 'Toby Collyer', number: 43, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-mufc-9', participantId: 'participant-manchester-united', name: 'Rasmus Hojlund', number: 9, role: 'Forward', photo: null, isActive: true },
  { id: 'member-mufc-11', participantId: 'participant-manchester-united', name: 'Joshua Zirkzee', number: 11, role: 'Forward', photo: null, isActive: true },
  { id: 'member-mufc-16', participantId: 'participant-manchester-united', name: 'Amad Diallo', number: 16, role: 'Forward', photo: null, isActive: true },
  { id: 'member-mufc-17', participantId: 'participant-manchester-united', name: 'Alejandro Garnacho', number: 17, role: 'Forward', photo: null, isActive: false },
  { id: 'member-mufc-10', participantId: 'participant-manchester-united', name: 'Matheus Cunha', number: 10, role: 'Forward', photo: null, isActive: false },
  { id: 'member-mufc-25f', participantId: 'participant-manchester-united', name: 'Jadon Sancho', number: 25, role: 'Forward', photo: null, isActive: false },
];

// ---------------------------------------------------------------------------
// Liverpool FC — Onboarded 2026-05-19
// ---------------------------------------------------------------------------
const LIVERPOOL_MEMBERS: readonly Member[] = [
  { id: 'member-liverpool-1', participantId: 'participant-liverpool', name: 'Owen Beck', number: 1, role: 'Defender', photo: null, isActive: true },
  { id: 'member-liverpool-2', participantId: 'participant-liverpool', name: 'Alisson Becker', number: 2, role: 'Goalkeeper', photo: null, isActive: true },
  { id: 'member-liverpool-3', participantId: 'participant-liverpool', name: 'Conor Bradley', number: 3, role: 'Defender', photo: null, isActive: true },
  { id: 'member-liverpool-4', participantId: 'participant-liverpool', name: 'Federico Chiesa', number: 4, role: 'Forward', photo: null, isActive: true },
  { id: 'member-liverpool-5', participantId: 'participant-liverpool', name: 'Harvey Davies', number: 5, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-liverpool-6', participantId: 'participant-liverpool', name: 'Hugo Ekitike', number: 6, role: 'Forward', photo: null, isActive: true },
  { id: 'member-liverpool-7', participantId: 'participant-liverpool', name: 'Wataru Endo', number: 7, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-liverpool-8', participantId: 'participant-liverpool', name: 'Jeremie Frimpong', number: 8, role: 'Defender', photo: null, isActive: true },
  { id: 'member-liverpool-9', participantId: 'participant-liverpool', name: 'Cody Gakpo', number: 9, role: 'Forward', photo: null, isActive: true },
  { id: 'member-liverpool-10', participantId: 'participant-liverpool', name: 'Joe Gomez', number: 10, role: 'Defender', photo: null, isActive: true },
  { id: 'member-liverpool-11', participantId: 'participant-liverpool', name: 'Ryan Gravenberch', number: 11, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-liverpool-12', participantId: 'participant-liverpool', name: 'Alexander Isak', number: 12, role: 'Forward', photo: null, isActive: false },
  { id: 'member-liverpool-13', participantId: 'participant-liverpool', name: 'Curtis Jones', number: 13, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-liverpool-14', participantId: 'participant-liverpool', name: 'Milos Kerkez', number: 14, role: 'Defender', photo: null, isActive: false },
  { id: 'member-liverpool-15', participantId: 'participant-liverpool', name: 'Ibrahima Konate', number: 15, role: 'Defender', photo: null, isActive: false },
  { id: 'member-liverpool-16', participantId: 'participant-liverpool', name: 'Alexis Mac Allister', number: 16, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-liverpool-17', participantId: 'participant-liverpool', name: 'Giorgi Mamardashvili', number: 17, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-liverpool-18', participantId: 'participant-liverpool', name: 'Calvin Ramsay', number: 18, role: 'Defender', photo: null, isActive: false },
  { id: 'member-liverpool-19', participantId: 'participant-liverpool', name: 'Andrew Robertson', number: 19, role: 'Defender', photo: null, isActive: false },
  { id: 'member-liverpool-20', participantId: 'participant-liverpool', name: 'Mohamed Salah', number: 20, role: 'Forward', photo: null, isActive: false },
  { id: 'member-liverpool-21', participantId: 'participant-liverpool', name: 'Dominik Szoboszlai', number: 21, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-liverpool-22', participantId: 'participant-liverpool', name: 'Virgil van Dijk', number: 22, role: 'Defender', photo: null, isActive: false },
  { id: 'member-liverpool-23', participantId: 'participant-liverpool', name: 'Rhys Williams', number: 23, role: 'Defender', photo: null, isActive: false },
  { id: 'member-liverpool-24', participantId: 'participant-liverpool', name: 'Florian Wirtz', number: 24, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-liverpool-25', participantId: 'participant-liverpool', name: 'Frederick Woodman', number: 25, role: 'Goalkeeper', photo: null, isActive: false },
];

// ---------------------------------------------------------------------------
// Chelsea FC — Onboarded 2026-05-18
// ---------------------------------------------------------------------------
const CHELSEA_MEMBERS: readonly Member[] = [
  { id: 'member-chelsea-1', participantId: 'participant-chelsea', name: 'Robert Sanchez', number: 1, role: 'Goalkeeper', photo: null, isActive: true },
  { id: 'member-chelsea-12', participantId: 'participant-chelsea', name: 'Filip Jorgensen', number: 12, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-chelsea-28', participantId: 'participant-chelsea', name: 'Teddy Sharman-Lowe', number: 28, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-chelsea-44', participantId: 'participant-chelsea', name: 'Gaga Slonina', number: 44, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-chelsea-3', participantId: 'participant-chelsea', name: 'Marc Cucurella', number: 3, role: 'Defender/wing-back', photo: null, isActive: true },
  { id: 'member-chelsea-4', participantId: 'participant-chelsea', name: 'Tosin Adarabioyo', number: 4, role: 'Centre-back', photo: null, isActive: true },
  { id: 'member-chelsea-5', participantId: 'participant-chelsea', name: 'Benoit Badiashile', number: 5, role: 'Centre-back', photo: null, isActive: true },
  { id: 'member-chelsea-6', participantId: 'participant-chelsea', name: 'Levi Colwill', number: 6, role: 'Centre-back', photo: null, isActive: true },
  { id: 'member-chelsea-19', participantId: 'participant-chelsea', name: 'Mamadou Sarr', number: 19, role: 'Centre-back', photo: null, isActive: false },
  { id: 'member-chelsea-2', participantId: 'participant-chelsea', name: 'Axel Disasi', number: 2, role: 'Centre-back', photo: null, isActive: false },
  { id: 'member-chelsea-21', participantId: 'participant-chelsea', name: 'Ben Chilwell', number: 21, role: 'Defender', photo: null, isActive: false },
  { id: 'member-chelsea-24', participantId: 'participant-chelsea', name: 'Reece James', number: 24, role: 'Defender', photo: null, isActive: false },
  { id: 'member-chelsea-7', participantId: 'participant-chelsea', name: 'Pedro Neto', number: 7, role: 'Winger', photo: null, isActive: true },
  { id: 'member-chelsea-8', participantId: 'participant-chelsea', name: 'Enzo Fernandez', number: 8, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-chelsea-10', participantId: 'participant-chelsea', name: 'Mykhailo Mudryk', number: 10, role: 'Winger', photo: null, isActive: true },
  { id: 'member-chelsea-11', participantId: 'participant-chelsea', name: 'Noni Madueke', number: 11, role: 'Winger', photo: null, isActive: true },
  { id: 'member-chelsea-15', participantId: 'participant-chelsea', name: 'Nicolas Jackson', number: 15, role: 'Forward', photo: null, isActive: false },
  { id: 'member-chelsea-17', participantId: 'participant-chelsea', name: 'Carney Chukwuemeka', number: 17, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-chelsea-20', participantId: 'participant-chelsea', name: 'Cole Palmer', number: 20, role: 'Forward', photo: null, isActive: false },
  { id: 'member-chelsea-23', participantId: 'participant-chelsea', name: 'Moises Caicedo', number: 23, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-chelsea-25', participantId: 'participant-chelsea', name: 'Romeo Lavia', number: 25, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-chelsea-31', participantId: 'participant-chelsea', name: 'Joao Felix', number: 31, role: 'Forward', photo: null, isActive: false },
  { id: 'member-chelsea-36', participantId: 'participant-chelsea', name: 'Tyrique George', number: 36, role: 'Forward', photo: null, isActive: false },
  { id: 'member-chelsea-38', participantId: 'participant-chelsea', name: 'Marc Guiu', number: 38, role: 'Forward', photo: null, isActive: false },
];

// ---------------------------------------------------------------------------
// Manchester City — Onboarded 2026-05-19
// ---------------------------------------------------------------------------
const MAN_CITY_MEMBERS: readonly Member[] = [
  { id: 'member-mcfc-18', participantId: 'participant-manchester-city', name: 'Stefan Ortega', number: 18, role: 'Goalkeeper', photo: null, isActive: true },
  { id: 'member-mcfc-31', participantId: 'participant-manchester-city', name: 'Ederson', number: 31, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-mcfc-13', participantId: 'participant-manchester-city', name: 'Marcus Bettinelli', number: 13, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-mcfc-3', participantId: 'participant-manchester-city', name: 'Ruben Dias', number: 3, role: 'Defender', photo: null, isActive: true },
  { id: 'member-mcfc-5', participantId: 'participant-manchester-city', name: 'John Stones', number: 5, role: 'Defender', photo: null, isActive: true },
  { id: 'member-mcfc-6', participantId: 'participant-manchester-city', name: 'Nathan Ake', number: 6, role: 'Defender', photo: null, isActive: true },
  { id: 'member-mcfc-22', participantId: 'participant-manchester-city', name: 'Vitor Reis', number: 22, role: 'Defender', photo: null, isActive: true },
  { id: 'member-mcfc-24', participantId: 'participant-manchester-city', name: 'Josko Gvardiol', number: 24, role: 'Defender', photo: null, isActive: false },
  { id: 'member-mcfc-25', participantId: 'participant-manchester-city', name: 'Manuel Akanji', number: 25, role: 'Defender', photo: null, isActive: false },
  { id: 'member-mcfc-45', participantId: 'participant-manchester-city', name: 'Abdukodir Khusanov', number: 45, role: 'Defender', photo: null, isActive: false },
  { id: 'member-mcfc-82', participantId: 'participant-manchester-city', name: 'Rico Lewis', number: 82, role: 'Defender', photo: null, isActive: false },
  { id: 'member-mcfc-21', participantId: 'participant-manchester-city', name: 'Rayan Ait-Nouri', number: 21, role: 'Defender', photo: null, isActive: false },
  { id: 'member-mcfc-8', participantId: 'participant-manchester-city', name: 'Mateo Kovacic', number: 8, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-mcfc-10', participantId: 'participant-manchester-city', name: 'Jack Grealish', number: 10, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-mcfc-14', participantId: 'participant-manchester-city', name: 'Nico Gonzalez', number: 14, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-mcfc-16', participantId: 'participant-manchester-city', name: 'Rodri', number: 16, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-mcfc-19', participantId: 'participant-manchester-city', name: 'Ilkay Gundogan', number: 19, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-mcfc-20', participantId: 'participant-manchester-city', name: 'Bernardo Silva', number: 20, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-mcfc-27', participantId: 'participant-manchester-city', name: 'Matheus Nunes', number: 27, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-mcfc-30', participantId: 'participant-manchester-city', name: 'Claudio Echeverri', number: 30, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-mcfc-47', participantId: 'participant-manchester-city', name: 'Phil Foden', number: 47, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-mcfc-52', participantId: 'participant-manchester-city', name: 'Oscar Bobb', number: 52, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-mcfc-87', participantId: 'participant-manchester-city', name: 'James McAtee', number: 87, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-mcfc-4', participantId: 'participant-manchester-city', name: 'Tijjani Reijnders', number: 4, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-mcfc-29', participantId: 'participant-manchester-city', name: 'Rayan Cherki', number: 29, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-mcfc-7', participantId: 'participant-manchester-city', name: 'Omar Marmoush', number: 7, role: 'Forward', photo: null, isActive: true },
  { id: 'member-mcfc-9', participantId: 'participant-manchester-city', name: 'Erling Haaland', number: 9, role: 'Forward', photo: null, isActive: true },
  { id: 'member-mcfc-11', participantId: 'participant-manchester-city', name: 'Jeremy Doku', number: 11, role: 'Forward', photo: null, isActive: true },
  { id: 'member-mcfc-26', participantId: 'participant-manchester-city', name: 'Savinho', number: 26, role: 'Forward', photo: null, isActive: false },
];

// ---------------------------------------------------------------------------
// Tottenham Hotspur — Onboarded
// ---------------------------------------------------------------------------
const TOTTENHAM_MEMBERS: readonly Member[] = [
  { id: 'member-spurs-1', participantId: 'participant-tottenham', name: 'Brandon Austin', number: 1, role: 'Goalkeeper', photo: null, isActive: true },
  { id: 'member-spurs-10', participantId: 'participant-tottenham', name: 'Antonin Kinsky', number: 10, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-spurs-24', participantId: 'participant-tottenham', name: 'Guglielmo Vicario', number: 24, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-spurs-5', participantId: 'participant-tottenham', name: 'Kevin Danso', number: 5, role: 'Defender', photo: null, isActive: true },
  { id: 'member-spurs-6', participantId: 'participant-tottenham', name: 'Ben Davies', number: 6, role: 'Defender', photo: null, isActive: true },
  { id: 'member-spurs-8', participantId: 'participant-tottenham', name: 'Radu Dragusin', number: 8, role: 'Defender', photo: null, isActive: true },
  { id: 'member-spurs-16', participantId: 'participant-tottenham', name: 'Pedro Porro', number: 16, role: 'Defender', photo: null, isActive: true },
  { id: 'member-spurs-17', participantId: 'participant-tottenham', name: 'Cristian Romero', number: 17, role: 'Defender', photo: null, isActive: false },
  { id: 'member-spurs-21', participantId: 'participant-tottenham', name: 'Djed Spence', number: 21, role: 'Defender', photo: null, isActive: false },
  { id: 'member-spurs-22', participantId: 'participant-tottenham', name: 'Destiny Udogie', number: 22, role: 'Defender', photo: null, isActive: false },
  { id: 'member-spurs-23', participantId: 'participant-tottenham', name: 'Micky van de Ven', number: 23, role: 'Defender', photo: null, isActive: false },
  { id: 'member-spurs-2', participantId: 'participant-tottenham', name: 'Rodrigo Bentancur', number: 2, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-spurs-3', participantId: 'participant-tottenham', name: 'Yves Bissouma', number: 3, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-spurs-4', participantId: 'participant-tottenham', name: 'Matthew Craig', number: 4, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-spurs-9', participantId: 'participant-tottenham', name: 'Conor Gallagher', number: 9, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-spurs-14', participantId: 'participant-tottenham', name: 'Joao Palhinha', number: 14, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-spurs-15', participantId: 'participant-tottenham', name: 'James Maddison', number: 15, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-spurs-18', participantId: 'participant-tottenham', name: 'Pape Sarr', number: 18, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-spurs-19', participantId: 'participant-tottenham', name: 'Xavi Simons', number: 19, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-spurs-13', participantId: 'participant-tottenham', name: 'Dejan Kulusevski', number: 13, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-spurs-7', participantId: 'participant-tottenham', name: 'Richarlison', number: 7, role: 'Forward', photo: null, isActive: true },
  { id: 'member-spurs-11', participantId: 'participant-tottenham', name: 'Randal Kolo Muani', number: 11, role: 'Forward', photo: null, isActive: true },
  { id: 'member-spurs-12', participantId: 'participant-tottenham', name: 'Mohammed Kudus', number: 12, role: 'Forward', photo: null, isActive: true },
  { id: 'member-spurs-20', participantId: 'participant-tottenham', name: 'Dominic Solanke', number: 20, role: 'Forward', photo: null, isActive: false },
];

// ---------------------------------------------------------------------------
// Leicester City — Onboarded 2026-05-19
// ---------------------------------------------------------------------------
const LEICESTER_MEMBERS: readonly Member[] = [
  { id: 'member-lcfc-1', participantId: 'participant-leicester', name: 'Jakub Stolarczyk', number: 1, role: 'Goalkeeper', photo: null, isActive: true },
  { id: 'member-lcfc-31', participantId: 'participant-leicester', name: 'Asmir Begovic', number: 31, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-lcfc-26-gk', participantId: 'participant-leicester', name: 'Fran Vieites', number: 26, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-lcfc-2', participantId: 'participant-leicester', name: 'James Justin', number: 2, role: 'Defender', photo: null, isActive: true },
  { id: 'member-lcfc-3', participantId: 'participant-leicester', name: 'Wout Faes', number: 3, role: 'Defender', photo: null, isActive: true },
  { id: 'member-lcfc-4', participantId: 'participant-leicester', name: 'Ben Nelson', number: 4, role: 'Defender', photo: null, isActive: true },
  { id: 'member-lcfc-5', participantId: 'participant-leicester', name: 'Caleb Okoli', number: 5, role: 'Defender', photo: null, isActive: true },
  { id: 'member-lcfc-15', participantId: 'participant-leicester', name: 'Harry Souttar', number: 15, role: 'Defender', photo: null, isActive: false },
  { id: 'member-lcfc-16', participantId: 'participant-leicester', name: 'Victor Kristiansen', number: 16, role: 'Defender', photo: null, isActive: false },
  { id: 'member-lcfc-21', participantId: 'participant-leicester', name: 'Ricardo Pereira', number: 21, role: 'Defender', photo: null, isActive: false },
  { id: 'member-lcfc-23', participantId: 'participant-leicester', name: 'Jannik Vestergaard', number: 23, role: 'Defender', photo: null, isActive: false },
  { id: 'member-lcfc-26', participantId: 'participant-leicester', name: 'Woyo Coulibaly', number: 26, role: 'Defender', photo: null, isActive: false },
  { id: 'member-lcfc-33', participantId: 'participant-leicester', name: 'Luke Thomas', number: 33, role: 'Defender', photo: null, isActive: false },
  { id: 'member-lcfc-8', participantId: 'participant-leicester', name: 'Harry Winks', number: 8, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-lcfc-17', participantId: 'participant-leicester', name: 'Hamza Choudhury', number: 17, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-lcfc-11', participantId: 'participant-leicester', name: 'Bilal El Khannouss', number: 11, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-lcfc-22', participantId: 'participant-leicester', name: 'Oliver Skipp', number: 22, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-lcfc-24', participantId: 'participant-leicester', name: 'Boubakary Soumare', number: 24, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-lcfc-18', participantId: 'participant-leicester', name: 'Jordan James', number: 18, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-lcfc-25', participantId: 'participant-leicester', name: 'Louis Page', number: 25, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-lcfc-34', participantId: 'participant-leicester', name: 'Michael Golding', number: 34, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-lcfc-36', participantId: 'participant-leicester', name: 'Sammy Braybrooke', number: 36, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-lcfc-9', participantId: 'participant-leicester', name: 'Jordan Ayew', number: 9, role: 'Forward', photo: null, isActive: true },
  { id: 'member-lcfc-10', participantId: 'participant-leicester', name: 'Stephy Mavididi', number: 10, role: 'Winger', photo: null, isActive: true },
  { id: 'member-lcfc-7', participantId: 'participant-leicester', name: 'Abdul Fatawu', number: 7, role: 'Winger', photo: null, isActive: true },
  { id: 'member-lcfc-20', participantId: 'participant-leicester', name: 'Patson Daka', number: 20, role: 'Forward', photo: null, isActive: false },
  { id: 'member-lcfc-14', participantId: 'participant-leicester', name: 'Bobby De Cordova-Reid', number: 14, role: 'Forward', photo: null, isActive: false },
  { id: 'member-lcfc-27', participantId: 'participant-leicester', name: 'Wanya Marcal', number: 27, role: 'Winger', photo: null, isActive: false },
  { id: 'member-lcfc-28', participantId: 'participant-leicester', name: 'Jeremy Monga', number: 28, role: 'Winger', photo: null, isActive: false },
  { id: 'member-lcfc-35', participantId: 'participant-leicester', name: 'Kasey McAteer', number: 35, role: 'Winger', photo: null, isActive: false },
  { id: 'member-lcfc-39', participantId: 'participant-leicester', name: 'Silko Thomas', number: 39, role: 'Winger', photo: null, isActive: false },
  { id: 'member-lcfc-56', participantId: 'participant-leicester', name: 'Olabade Aluko', number: 56, role: 'Forward', photo: null, isActive: false },
  { id: 'member-lcfc-61', participantId: 'participant-leicester', name: 'Stevie Bausor', number: 61, role: 'Forward', photo: null, isActive: false },
  { id: 'member-lcfc-65', participantId: 'participant-leicester', name: 'Jake Evans', number: 65, role: 'Forward', photo: null, isActive: false },
  { id: 'member-lcfc-37', participantId: 'participant-leicester', name: 'Will Alves', number: 37, role: 'Winger', photo: null, isActive: false },
];

// ---------------------------------------------------------------------------
// Everton FC — Onboarded 2026-05-19
// ---------------------------------------------------------------------------
const EVERTON_MEMBERS: readonly Member[] = [
  { id: 'member-efc-1', participantId: 'participant-everton', name: 'Jordan Pickford', number: 1, role: 'Goalkeeper', photo: null, isActive: true },
  { id: 'member-efc-31', participantId: 'participant-everton', name: 'Thomas King', number: 31, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-efc-12', participantId: 'participant-everton', name: 'Mark Travers', number: 12, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-efc-53', participantId: 'participant-everton', name: 'Harry Tyrer', number: 53, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-efc-2', participantId: 'participant-everton', name: 'Nathan Patterson', number: 2, role: 'Defender', photo: null, isActive: true },
  { id: 'member-efc-3', participantId: 'participant-everton', name: 'Jarrad Branthwaite', number: 3, role: 'Defender', photo: null, isActive: true },
  { id: 'member-efc-4', participantId: 'participant-everton', name: 'Seamus Coleman', number: 4, role: 'Defender', photo: null, isActive: true },
  { id: 'member-efc-5', participantId: 'participant-everton', name: 'Michael Keane', number: 5, role: 'Defender', photo: null, isActive: true },
  { id: 'member-efc-6', participantId: 'participant-everton', name: 'James Tarkowski', number: 6, role: 'Defender', photo: null, isActive: false },
  { id: 'member-efc-15', participantId: 'participant-everton', name: "Jake O'Brien", number: 15, role: 'Defender', photo: null, isActive: false },
  { id: 'member-efc-16', participantId: 'participant-everton', name: 'Vitalii Mykolenko', number: 16, role: 'Defender', photo: null, isActive: false },
  { id: 'member-efc-64', participantId: 'participant-everton', name: 'Reece Welch', number: 64, role: 'Defender', photo: null, isActive: false },
  { id: 'member-efc-22', participantId: 'participant-everton', name: 'Kiernan Dewsbury-Hall', number: 22, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-efc-24', participantId: 'participant-everton', name: 'Carlos Jonas Alcaraz', number: 24, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-efc-27', participantId: 'participant-everton', name: 'Idrissa Gana Gueye', number: 27, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-efc-34', participantId: 'participant-everton', name: 'Merlin Rohl', number: 34, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-efc-37', participantId: 'participant-everton', name: 'James Garner', number: 37, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-efc-42', participantId: 'participant-everton', name: 'Timothy Iroegbunam', number: 42, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-efc-7', participantId: 'participant-everton', name: 'Dwight McNeil', number: 7, role: 'Winger', photo: null, isActive: true },
  { id: 'member-efc-10', participantId: 'participant-everton', name: 'Iliman Ndiaye', number: 10, role: 'Winger', photo: null, isActive: true },
  { id: 'member-efc-18', participantId: 'participant-everton', name: 'Jack Grealish', number: 18, role: 'Winger', photo: null, isActive: true },
  { id: 'member-efc-9', participantId: 'participant-everton', name: 'Norberto Bercique Gomes Betuncal', number: 9, role: 'Forward', photo: null, isActive: false },
  { id: 'member-efc-11', participantId: 'participant-everton', name: 'Thierno Mamadou Barry', number: 11, role: 'Forward', photo: null, isActive: false },
];

// ---------------------------------------------------------------------------
// West Ham United — Onboarded 2026-05-19
// ---------------------------------------------------------------------------
const WEST_HAM_MEMBERS: readonly Member[] = [
  { id: 'member-whu-1', participantId: 'participant-west-ham', name: 'Lukasz Fabianski', number: 1, role: 'Goalkeeper', photo: null, isActive: true },
  { id: 'member-whu-12', participantId: 'participant-west-ham', name: 'Krisztian Hegyi', number: 12, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-whu-16', participantId: 'participant-west-ham', name: 'Mads Hermansen', number: 16, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-whu-23', participantId: 'participant-west-ham', name: 'Alphonse Areola', number: 23, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-whu-2', participantId: 'participant-west-ham', name: 'Kyle Walker-Peters', number: 2, role: 'Defender', photo: null, isActive: true },
  { id: 'member-whu-5', participantId: 'participant-west-ham', name: 'Igor Julio', number: 5, role: 'Defender', photo: null, isActive: true },
  { id: 'member-whu-15', participantId: 'participant-west-ham', name: 'Konstantinos Mavropanos', number: 15, role: 'Defender', photo: null, isActive: true },
  { id: 'member-whu-25', participantId: 'participant-west-ham', name: 'Jean-Clair Todibo', number: 25, role: 'Defender', photo: null, isActive: true },
  { id: 'member-whu-26', participantId: 'participant-west-ham', name: 'Maximilian Kilman', number: 26, role: 'Defender', photo: null, isActive: false },
  { id: 'member-whu-29', participantId: 'participant-west-ham', name: 'Aaron Wan-Bissaka', number: 29, role: 'Defender', photo: null, isActive: false },
  { id: 'member-whu-8', participantId: 'participant-west-ham', name: 'James Ward-Prowse', number: 8, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-whu-10', participantId: 'participant-west-ham', name: 'Lucas Paqueta', number: 10, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-whu-24', participantId: 'participant-west-ham', name: 'Guido Rodriguez', number: 24, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-whu-27', participantId: 'participant-west-ham', name: 'Soungoutou Magassa', number: 27, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-whu-28', participantId: 'participant-west-ham', name: 'Tomas Soucek', number: 28, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-whu-32', participantId: 'participant-west-ham', name: 'Freddie Potts', number: 32, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-whu-39', participantId: 'participant-west-ham', name: 'Andrew Irving', number: 39, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-whu-7', participantId: 'participant-west-ham', name: 'Crysencio Summerville', number: 7, role: 'Winger', photo: null, isActive: true },
  { id: 'member-whu-20', participantId: 'participant-west-ham', name: 'Jarrod Bowen', number: 20, role: 'Winger', photo: null, isActive: true },
  { id: 'member-whu-9', participantId: 'participant-west-ham', name: 'Callum Wilson', number: 9, role: 'Forward', photo: null, isActive: true },
  { id: 'member-whu-11', participantId: 'participant-west-ham', name: 'Niclas Fullkrug', number: 11, role: 'Forward', photo: null, isActive: false },
];

// ---------------------------------------------------------------------------
// Aston Villa — Onboarded 2026-05-19
// ---------------------------------------------------------------------------
const ASTON_VILLA_MEMBERS: readonly Member[] = [
  { id: 'member-avfc-13', participantId: 'participant-aston-villa', name: 'Marco Bizot', number: 13, role: 'Goalkeeper', photo: null, isActive: true },
  { id: 'member-avfc-23-gk', participantId: 'participant-aston-villa', name: 'Emiliano Martinez', number: 23, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-avfc-2', participantId: 'participant-aston-villa', name: 'Matthew Cash', number: 2, role: 'Defender', photo: null, isActive: true },
  { id: 'member-avfc-4', participantId: 'participant-aston-villa', name: 'Ezri Konsa', number: 4, role: 'Defender', photo: null, isActive: true },
  { id: 'member-avfc-5', participantId: 'participant-aston-villa', name: 'Pau Torres', number: 5, role: 'Defender', photo: null, isActive: true },
  { id: 'member-avfc-5b', participantId: 'participant-aston-villa', name: 'Tyrone Mings', number: 5, role: 'Defender', photo: null, isActive: true },
  { id: 'member-avfc-12', participantId: 'participant-aston-villa', name: 'Lucas Digne', number: 12, role: 'Defender', photo: null, isActive: false },
  { id: 'member-avfc-16', participantId: 'participant-aston-villa', name: 'Andres Garcia', number: 16, role: 'Defender', photo: null, isActive: false },
  { id: 'member-avfc-18', participantId: 'participant-aston-villa', name: 'Victor Nilsson Lindelof', number: 18, role: 'Defender', photo: null, isActive: false },
  { id: 'member-avfc-22-def', participantId: 'participant-aston-villa', name: 'Ian Maatsen', number: 22, role: 'Defender', photo: null, isActive: false },
  { id: 'member-avfc-6', participantId: 'participant-aston-villa', name: 'Ross Barkley', number: 6, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-avfc-8', participantId: 'participant-aston-villa', name: 'Harvey Elliott', number: 8, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-avfc-10', participantId: 'participant-aston-villa', name: 'Emiliano Buendia', number: 10, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-avfc-17', participantId: 'participant-aston-villa', name: 'Amadou Onana', number: 17, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-avfc-21', participantId: 'participant-aston-villa', name: 'Douglas Luiz', number: 21, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-avfc-24', participantId: 'participant-aston-villa', name: 'Youri Tielemans', number: 24, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-avfc-44', participantId: 'participant-aston-villa', name: 'Boubacar Kamara', number: 44, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-avfc-7', participantId: 'participant-aston-villa', name: 'John McGinn', number: 7, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-avfc-19', participantId: 'participant-aston-villa', name: 'Morgan Rogers', number: 19, role: 'Winger', photo: null, isActive: true },
  { id: 'member-avfc-20', participantId: 'participant-aston-villa', name: 'Jadon Sancho', number: 20, role: 'Winger', photo: null, isActive: true },
  { id: 'member-avfc-31', participantId: 'participant-aston-villa', name: 'Leon Bailey', number: 31, role: 'Winger', photo: null, isActive: true },
  { id: 'member-avfc-22-fwd', participantId: 'participant-aston-villa', name: 'Kevin Oghenetega Tamaraebi Bakumo-Abraham', number: 22, role: 'Forward', photo: null, isActive: false },
  { id: 'member-avfc-23-fwd', participantId: 'participant-aston-villa', name: 'Ollie Watkins', number: 23, role: 'Forward', photo: null, isActive: false },
];

// ---------------------------------------------------------------------------
// Newcastle United — Onboarded 2026-05-19
// ---------------------------------------------------------------------------
const NEWCASTLE_MEMBERS: readonly Member[] = [
  { id: 'member-nufc-1', participantId: 'participant-newcastle', name: 'Nick Pope', number: 1, role: 'Goalkeeper', photo: null, isActive: true },
  { id: 'member-nufc-29', participantId: 'participant-newcastle', name: 'Mark Gillespie', number: 29, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-nufc-32', participantId: 'participant-newcastle', name: 'Aaron Ramsdale', number: 32, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-nufc-26', participantId: 'participant-newcastle', name: 'John Ruddy', number: 26, role: 'Goalkeeper', photo: null, isActive: false },
  { id: 'member-nufc-2', participantId: 'participant-newcastle', name: 'Kieran Trippier', number: 2, role: 'Defender', photo: null, isActive: true },
  { id: 'member-nufc-4', participantId: 'participant-newcastle', name: 'Sven Botman', number: 4, role: 'Defender', photo: null, isActive: true },
  { id: 'member-nufc-5', participantId: 'participant-newcastle', name: 'Fabian Schar', number: 5, role: 'Defender', photo: null, isActive: true },
  { id: 'member-nufc-6', participantId: 'participant-newcastle', name: 'Jamaal Lascelles', number: 6, role: 'Defender', photo: null, isActive: true },
  { id: 'member-nufc-12', participantId: 'participant-newcastle', name: 'Malick Thiaw', number: 12, role: 'Defender', photo: null, isActive: false },
  { id: 'member-nufc-17', participantId: 'participant-newcastle', name: 'Emil Krafth', number: 17, role: 'Defender', photo: null, isActive: false },
  { id: 'member-nufc-21', participantId: 'participant-newcastle', name: 'Tino Livramento', number: 21, role: 'Defender', photo: null, isActive: false },
  { id: 'member-nufc-30', participantId: 'participant-newcastle', name: 'Harrison Ashby', number: 30, role: 'Defender', photo: null, isActive: false },
  { id: 'member-nufc-33', participantId: 'participant-newcastle', name: 'Dan Burn', number: 33, role: 'Defender', photo: null, isActive: false },
  { id: 'member-nufc-7', participantId: 'participant-newcastle', name: 'Joelinton', number: 7, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-nufc-8', participantId: 'participant-newcastle', name: 'Sandro Tonali', number: 8, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-nufc-28', participantId: 'participant-newcastle', name: 'Joe Willock', number: 28, role: 'Midfielder', photo: null, isActive: true },
  { id: 'member-nufc-39', participantId: 'participant-newcastle', name: 'Bruno Guimaraes', number: 39, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-nufc-41', participantId: 'participant-newcastle', name: 'Jacob Ramsey', number: 41, role: 'Midfielder', photo: null, isActive: false },
  { id: 'member-nufc-10', participantId: 'participant-newcastle', name: 'Anthony Gordon', number: 10, role: 'Winger', photo: null, isActive: true },
  { id: 'member-nufc-11', participantId: 'participant-newcastle', name: 'Harvey Barnes', number: 11, role: 'Winger', photo: null, isActive: true },
  { id: 'member-nufc-20', participantId: 'participant-newcastle', name: 'Anthony Elanga', number: 20, role: 'Winger', photo: null, isActive: true },
  { id: 'member-nufc-23', participantId: 'participant-newcastle', name: 'Jacob Murphy', number: 23, role: 'Winger', photo: null, isActive: false },
  { id: 'member-nufc-9', participantId: 'participant-newcastle', name: 'Yoane Wissa', number: 9, role: 'Forward', photo: null, isActive: false },
  { id: 'member-nufc-18', participantId: 'participant-newcastle', name: 'Will Osula', number: 18, role: 'Forward', photo: null, isActive: false },
  { id: 'member-nufc-27', participantId: 'participant-newcastle', name: 'Nick Woltemade', number: 27, role: 'Forward', photo: null, isActive: false },
];

// ---------------------------------------------------------------------------
// EPL Participants — all teams now fully populated from the canonical CSV
// ---------------------------------------------------------------------------
const EPL_PARTICIPANTS: readonly Participant[] = [
  {
    id: 'participant-arsenal',
    organisationId: 'organisation-epl',
    name: 'Arsenal FC',
    handle: '@arsenal_official',
    badge: '/assets/icons/arsenal.png',
    ...metaPending(CREATED_DEFAULT, '2026-05-20T10:24:47.655Z'),
    competesIn: [{ id: 'organisation-epl', name: 'English Premier League' }, { id: 'organisation-ucl', name: 'UEFA Champions League' }],
    members: ARSENAL_MEMBERS,
  },
  {
    id: 'participant-manchester-united',
    organisationId: 'organisation-epl',
    name: 'Manchester United',
    handle: '@manutd',
    badge: '/assets/icons/manchester-united.png',
    ...metaOnboarded(CREATED_DEFAULT, '2026-05-19T12:47:38.220Z', '2026-05-19T12:47:38.220Z'),
    competesIn: [{ id: 'organisation-epl', name: 'English Premier League' }],
    members: MAN_UTD_MEMBERS,
  },
  {
    id: 'participant-liverpool',
    organisationId: 'organisation-epl',
    name: 'Liverpool FC',
    handle: '@liverpoolfc',
    badge: '/assets/icons/liverpool.png',
    ...metaOnboarded(CREATED_DEFAULT, '2026-05-19T12:44:55.843Z', '2026-05-19T12:44:55.843Z'),
    competesIn: [{ id: 'organisation-epl', name: 'English Premier League' }],
    members: LIVERPOOL_MEMBERS,
  },
  {
    id: 'participant-chelsea',
    organisationId: 'organisation-epl',
    name: 'Chelsea FC',
    handle: '@chelsea_fc_official',
    badge: '/assets/icons/chelsea.png',
    ...metaOnboarded(CREATED_DEFAULT, '2026-05-18T09:00:00Z', '2026-05-18T09:00:00Z'),
    competesIn: [{ id: 'organisation-epl', name: 'English Premier League' }, { id: 'organisation-ucl', name: 'UEFA Champions League' }],
    members: CHELSEA_MEMBERS,
  },
  {
    id: 'participant-manchester-city',
    organisationId: 'organisation-epl',
    name: 'Manchester City',
    handle: '@mancity',
    badge: '/assets/icons/manchester-city.png',
    ...metaOnboarded(CREATED_DEFAULT, '2026-05-19T12:51:29.722Z', '2026-05-19T12:51:29.722Z'),
    competesIn: [{ id: 'organisation-epl', name: 'English Premier League' }],
    members: MAN_CITY_MEMBERS,
  },
  {
    id: 'participant-tottenham',
    organisationId: 'organisation-epl',
    name: 'Tottenham Hotspur',
    handle: '@spursofficial',
    badge: '/assets/icons/tottenham.png',
    ...metaOnboarded(CREATED_DEFAULT, '2026-05-19T13:32:03.436Z', '2026-05-18T09:00:00Z'),
    competesIn: [{ id: 'organisation-epl', name: 'English Premier League' }],
    members: TOTTENHAM_MEMBERS,
  },
  {
    id: 'participant-leicester',
    organisationId: 'organisation-epl',
    name: 'Leicester City',
    handle: '@lcfc',
    badge: null,
    ...metaOnboarded(CREATED_DEFAULT, '2026-05-19T13:56:34.066Z', '2026-05-19T13:56:34.066Z'),
    competesIn: [{ id: 'organisation-epl', name: 'English Premier League' }],
    members: LEICESTER_MEMBERS,
  },
  {
    id: 'participant-everton',
    organisationId: 'organisation-epl',
    name: 'Everton FC',
    handle: '@everton',
    badge: null,
    ...metaOnboarded(CREATED_DEFAULT, '2026-05-19T13:59:50.793Z', '2026-05-19T13:59:50.793Z'),
    competesIn: [{ id: 'organisation-epl', name: 'English Premier League' }],
    members: EVERTON_MEMBERS,
  },
  {
    id: 'participant-west-ham',
    organisationId: 'organisation-epl',
    name: 'West Ham United',
    handle: '@westham',
    badge: null,
    ...metaOnboarded(CREATED_DEFAULT, '2026-05-19T14:00:37.623Z', '2026-05-19T14:00:37.623Z'),
    competesIn: [{ id: 'organisation-epl', name: 'English Premier League' }],
    members: WEST_HAM_MEMBERS,
  },
  {
    id: 'participant-aston-villa',
    organisationId: 'organisation-epl',
    name: 'Aston Villa',
    handle: '@avfcofficial',
    badge: null,
    ...metaOnboarded(CREATED_DEFAULT, '2026-05-19T14:02:48.952Z', '2026-05-19T14:02:48.952Z'),
    competesIn: [{ id: 'organisation-epl', name: 'English Premier League' }],
    members: ASTON_VILLA_MEMBERS,
  },
  {
    id: 'participant-newcastle',
    organisationId: 'organisation-epl',
    name: 'Newcastle United',
    handle: '@nufc',
    badge: null,
    ...metaOnboarded(CREATED_DEFAULT, '2026-05-19T14:05:17.697Z', '2026-05-19T14:05:17.697Z'),
    competesIn: [{ id: 'organisation-epl', name: 'English Premier League' }],
    members: NEWCASTLE_MEMBERS,
  },
  { id: 'participant-brighton', organisationId: 'organisation-epl', name: 'Brighton & Hove Albion', handle: '@officialbhafc', badge: null, ...metaPending(), competesIn: [{ id: 'organisation-epl', name: 'English Premier League' }], members: [] },
  { id: 'participant-crystal-palace', organisationId: 'organisation-epl', name: 'Crystal Palace', handle: '@cpfc', badge: null, ...metaPending(), competesIn: [{ id: 'organisation-epl', name: 'English Premier League' }], members: [] },
  { id: 'participant-brentford', organisationId: 'organisation-epl', name: 'Brentford', handle: '@brentfordfc', badge: null, ...metaPending(), competesIn: [{ id: 'organisation-epl', name: 'English Premier League' }], members: [] },
  { id: 'participant-wolves', organisationId: 'organisation-epl', name: 'Wolverhampton Wanderers', handle: '@wolves', badge: null, ...metaPending(), competesIn: [{ id: 'organisation-epl', name: 'English Premier League' }], members: [] },
  { id: 'participant-fulham', organisationId: 'organisation-epl', name: 'Fulham', handle: '@fulhamfc', badge: null, ...metaPending(), competesIn: [{ id: 'organisation-epl', name: 'English Premier League' }], members: [] },
  { id: 'participant-bournemouth', organisationId: 'organisation-epl', name: 'AFC Bournemouth', handle: '@afcbournemouth', badge: null, ...metaPending(), competesIn: [{ id: 'organisation-epl', name: 'English Premier League' }], members: [] },
  { id: 'participant-nottingham-forest', organisationId: 'organisation-epl', name: 'Nottingham Forest', handle: '@nffc', badge: null, ...metaPending(), competesIn: [{ id: 'organisation-epl', name: 'English Premier League' }], members: [] },
  { id: 'participant-southampton', organisationId: 'organisation-epl', name: 'Southampton', handle: '@southamptonfc', badge: null, ...metaPending(), competesIn: [{ id: 'organisation-epl', name: 'English Premier League' }], members: [] },
  { id: 'participant-ipswich', organisationId: 'organisation-epl', name: 'Ipswich Town', handle: '@ipswichtown', badge: null, ...metaPending(), competesIn: [{ id: 'organisation-epl', name: 'English Premier League' }], members: [] },
];

const LA_LIGA_PARTICIPANTS: readonly Participant[] = [
  { id: 'participant-real-madrid', organisationId: 'organisation-la-liga', name: 'Real Madrid', handle: '@realmadrid', badge: null, ...metaOnboarded(), competesIn: [{ id: 'organisation-la-liga', name: 'La Liga' }, { id: 'organisation-ucl', name: 'UEFA Champions League' }], members: [] },
  { id: 'participant-barcelona', organisationId: 'organisation-la-liga', name: 'FC Barcelona', handle: '@fcbarcelona', badge: null, ...metaOnboarded(), competesIn: [{ id: 'organisation-la-liga', name: 'La Liga' }, { id: 'organisation-ucl', name: 'UEFA Champions League' }], members: [] },
  { id: 'participant-atletico-madrid', organisationId: 'organisation-la-liga', name: 'Atletico Madrid', handle: '@atletienglish', badge: null, ...metaPending(), competesIn: [{ id: 'organisation-la-liga', name: 'La Liga' }], members: [] },
  { id: 'participant-sevilla', organisationId: 'organisation-la-liga', name: 'Sevilla FC', handle: '@sevillafc_eng', badge: null, ...metaPending(), competesIn: [{ id: 'organisation-la-liga', name: 'La Liga' }], members: [] },
  { id: 'participant-valencia', organisationId: 'organisation-la-liga', name: 'Valencia CF', handle: '@valenciacf_en', badge: null, ...metaPending(), competesIn: [{ id: 'organisation-la-liga', name: 'La Liga' }], members: [] },
];

const UEFA_ORGANISATIONS: readonly Organisation[] = [
  { id: 'organisation-epl', governingBodyId: 'body-uefa', name: 'English Premier League', handle: '@english_premier_league', badge: null, ...metaOnboarded(), participants: EPL_PARTICIPANTS },
  { id: 'organisation-la-liga', governingBodyId: 'body-uefa', name: 'La Liga', handle: '@laliga', badge: null, ...metaPending(), participants: LA_LIGA_PARTICIPANTS },
  { id: 'organisation-bundesliga', governingBodyId: 'body-uefa', name: 'Bundesliga', handle: '@bundesliga_en', badge: null, ...metaOnboarded(), participants: [] },
  { id: 'organisation-serie-a', governingBodyId: 'body-uefa', name: 'Serie A', handle: '@seriea_en', badge: null, ...metaOnboarded(), participants: [] },
  { id: 'organisation-ligue-1', governingBodyId: 'body-uefa', name: 'Ligue 1', handle: '@ligue1ubereats', badge: null, ...metaPending(), participants: [] },
  { id: 'organisation-eredivisie', governingBodyId: 'body-uefa', name: 'Eredivisie', handle: '@eredivisie', badge: null, ...metaPending(), participants: [] },
  { id: 'organisation-primeira-liga', governingBodyId: 'body-uefa', name: 'Primeira Liga', handle: '@ligaportugal', badge: null, ...metaOnboarded(), participants: [] },
  { id: 'organisation-belgian-pro', governingBodyId: 'body-uefa', name: 'Belgian Pro League', handle: '@proleagueBE', badge: null, ...metaOnboarded(), participants: [] },
  { id: 'organisation-scottish-premiership', governingBodyId: 'body-uefa', name: 'Scottish Premiership', handle: '@spfl', badge: null, ...metaOnboarded(), participants: [] },
  { id: 'organisation-super-lig', governingBodyId: 'body-uefa', name: 'Super Lig', handle: '@trendyolsuperlig', badge: null, ...metaOnboarded(), participants: [] },
];

const FOOTBALL_BODIES: readonly GoverningBody[] = [
  { id: 'body-uefa', sportId: 'sport-football', name: 'UEFA', handle: '@uefa_official', badge: null, ...metaOnboarded(), organisations: UEFA_ORGANISATIONS },
  { id: 'body-afc', sportId: 'sport-football', name: 'AFC', handle: '@theafcdotcom', badge: null, ...metaPending(), organisations: [] },
  { id: 'body-caf', sportId: 'sport-football', name: 'CAF', handle: '@caf_online_en', badge: null, ...metaOnboarded(), organisations: [] },
  { id: 'body-conmebol', sportId: 'sport-football', name: 'CONMEBOL', handle: '@conmebol', badge: null, ...metaPending(), organisations: [] },
  { id: 'body-concacaf', sportId: 'sport-football', name: 'CONCACAF', handle: '@concacaf', badge: null, ...metaPending(), organisations: [] },
];

export const mockSports: readonly Sport[] = [
  {
    id: 'sport-football',
    name: 'Football',
    emoji: '⚽',
    color: '#2ED368',
    onboarded: true,
    createdAt: CREATED_FOOTBALL,
    updatedAt: UPDATED_FOOTBALL,
    onboardedAt: ONBOARDED_AT,
    governingBodies: FOOTBALL_BODIES,
  },
  { id: 'sport-basketball', name: 'Basketball', emoji: '🏀', color: '#F39C12', ...metaOnboarded(), governingBodies: [] },
  { id: 'sport-baseball', name: 'Baseball', emoji: '⚾', color: '#E74C3C', ...metaOnboarded(), governingBodies: [] },
  { id: 'sport-hockey', name: 'Hockey', emoji: '🏒', color: '#3498DB', ...metaPending(), governingBodies: [] },
  { id: 'sport-tennis', name: 'Tennis', emoji: '🎾', color: '#F1C40F', ...metaOnboarded(), governingBodies: [] },
  { id: 'sport-rugby', name: 'Rugby', emoji: '🏉', color: '#9B59B6', ...metaPending(), governingBodies: [] },
  { id: 'sport-volleyball', name: 'Volleyball', emoji: '🏐', color: '#1ABC9C', ...metaOnboarded(), governingBodies: [] },
  { id: 'sport-mma', name: 'MMA', emoji: '🥋', color: '#34495E', ...metaPending(), governingBodies: [] },
  { id: 'sport-snowboarding', name: 'Snowboarding', emoji: '🏂', color: '#5DADE2', ...metaPending(), governingBodies: [] },
  { id: 'sport-boxing', name: 'Boxing', emoji: '🥊', color: '#C0392B', ...metaPending(), governingBodies: [] },
  { id: 'sport-golf', name: 'Golf', emoji: '⛳', color: '#27AE60', ...metaOnboarded(), governingBodies: [] },
  { id: 'sport-swimming', name: 'Swimming', emoji: '🏊', color: '#2980B9', ...metaPending(), governingBodies: [] },
  { id: 'sport-gymnastics', name: 'Gymnastics', emoji: '🤸', color: '#E91E63', ...metaPending(), governingBodies: [] },
];

// Pre-computed table-row counts so the sports list doesn't have to walk the
// deep tree on every render. Numbers reflect what the mockup shows.
export const sportRowStats: ReadonlyMap<string, { bodies: number; orgs: number; participants: number }> = new Map([
  ['sport-football', { bodies: 5, orgs: 12, participants: 86 }],
  ['sport-basketball', { bodies: 5, orgs: 10, participants: 75 }],
  ['sport-baseball', { bodies: 3, orgs: 14, participants: 92 }],
  ['sport-hockey', { bodies: 6, orgs: 8, participants: 78 }],
  ['sport-tennis', { bodies: 2, orgs: 20, participants: 68 }],
  ['sport-rugby', { bodies: 7, orgs: 11, participants: 81 }],
  ['sport-volleyball', { bodies: 4, orgs: 13, participants: 79 }],
  ['sport-mma', { bodies: 5, orgs: 20, participants: 85 }],
  ['sport-snowboarding', { bodies: 2, orgs: 9, participants: 74 }],
  ['sport-boxing', { bodies: 4, orgs: 10, participants: 72 }],
  ['sport-golf', { bodies: 5, orgs: 8, participants: 65 }],
  ['sport-swimming', { bodies: 3, orgs: 12, participants: 80 }],
  ['sport-gymnastics', { bodies: 2, orgs: 15, participants: 60 }],
]);

// Top-of-page KPI totals on the Sports list (matches the mockup's banner).
export const sportTotals = {
  sports: 52,
  governingBodies: 241,
  organisations: 1347,
  participants: 12456,
};
