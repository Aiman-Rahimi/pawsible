/**
 * Sample data for local development and the public demo.
 * Safe to run more than once: every row has a fixed id or unique key and is upserted.
 * Shelters, pets and people here are invented.
 */
import { PrismaClient, type Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const DAY = 86_400_000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY);
const photo = (id: string) => `https://images.unsplash.com/photo-${id}?w=1200&q=80&auto=format&fit=crop`;

const shelters = [
  { slug: "kampung-paws", name: "Kampung Paws Rescue", city: "Kuala Lumpur", country: "MY", lat: 3.139, lng: 101.687, about: "A volunteer-run rescue rehoming dogs and cats found around the Klang Valley." },
  { slug: "tiong-bahru-animal-house", name: "Tiong Bahru Animal House", city: "Singapore", country: "SG", lat: 1.285, lng: 103.83, about: "Small-animal specialists. Most of our rabbits come from families who could no longer keep them." },
  { slug: "setagaya-pet-home", name: "Setagaya Pet Home", city: "Tokyo", country: "JP", lat: 35.646, lng: 139.653, about: "Foster-based. Every animal lives in a volunteer's home until adoption, so we know them well." },
  { slug: "hackney-rehoming", name: "Hackney Rehoming Centre", city: "London", country: "GB", lat: 51.545, lng: -0.055, about: "Rehoming dogs, cats and rabbits across east London since the 1990s." },
  { slug: "alfama-animais", name: "Alfama Animais", city: "Lisbon", country: "PT", lat: 38.712, lng: -9.13, about: "We take in street cats and dogs from the old town and the riverside." },
  { slug: "kreuzberg-tierhilfe", name: "Kreuzberg Tierhilfe", city: "Berlin", country: "DE", lat: 52.497, lng: 13.411, about: "City shelter with a quiet cat wing and a large dog run by the canal." },
  { slug: "red-hook-rescue", name: "Red Hook Rescue Collective", city: "New York", country: "US", lat: 40.676, lng: -74.01, about: "Brooklyn rescue focused on bully breeds and senior cats." },
  { slug: "vila-amigos", name: "Vila Amigos", city: "São Paulo", country: "BR", lat: -23.556, lng: -46.691, about: "Dogs and birds rescued from the street and from illegal trade." },
  { slug: "table-bay-welfare", name: "Table Bay Animal Welfare", city: "Cape Town", country: "ZA", lat: -33.925, lng: 18.424, about: "Community clinic and adoption centre serving the Cape Flats." },
  { slug: "fitzroy-pet-haven", name: "Fitzroy Pet Haven", city: "Melbourne", country: "AU", lat: -37.799, lng: 144.978, about: "Inner-city rehoming with a strong foster network." },
  { slug: "ngong-road-rescue", name: "Ngong Road Animal Rescue", city: "Nairobi", country: "KE", lat: -1.3, lng: 36.78, about: "Rescuing and rehoming dogs and cats across Nairobi." },
];

type SeedPet = {
  key: string; name: string; species: string; breed: string; age: number; weight: number; gender: string; color: string;
  traits: string[]; kids: boolean; pets: boolean; trained: boolean; vacc?: boolean; neut?: boolean;
  shelter: string; img: string; featured?: boolean; status?: "AVAILABLE" | "PENDING" | "ADOPTED"; days: number; about: string;
};

const pets: SeedPet[] = [
  { key: "mango", name: "Mango", species: "Dog", breed: "Pug", age: 4, weight: 8, gender: "Male", color: "Black", traits: ["Calm", "Cuddly", "Funny"], kids: true, pets: true, trained: true, shelter: "kampung-paws", img: "1517849845537-4d257902454a", featured: true, days: 3, about: "Mango snores, follows you from room to room and thinks every lap is his. He is happy with two short walks a day and a long nap in between. Fine in a flat, and he gets on with the resident cat at his foster home." },
  { key: "kiwi", name: "Kiwi", species: "Cat", breed: "British Shorthair mix", age: 0.4, weight: 1.6, gender: "Female", color: "Golden", traits: ["Playful", "Curious"], kids: true, pets: true, trained: true, neut: false, shelter: "tiong-bahru-animal-house", img: "1592194996308-7b43878e84a6", featured: true, days: 1, about: "Kiwi is a busy little kitten who will climb anything. She was raised with other kittens and a calm older cat, so she would suit a home with a friend to play with." },
  { key: "pepper", name: "Pepper", species: "Dog", breed: "Jack Russell Terrier", age: 3, weight: 7, gender: "Female", color: "Tricolour", traits: ["Energetic", "Clever", "Stubborn"], kids: true, pets: false, trained: true, shelter: "hackney-rehoming", img: "1561037404-61cd46aa615b", featured: true, days: 5, about: "Pepper learns fast and gets bored faster. She needs a home that likes long walks and puzzle toys. She chases cats, so she should be the only pet." },
  { key: "oreo", name: "Oreo", species: "Cat", breed: "Domestic Shorthair", age: 5, weight: 4.8, gender: "Male", color: "Black and white", traits: ["Calm", "Affectionate"], kids: true, pets: true, trained: true, shelter: "kreuzberg-tierhilfe", img: "1514888286974-6c03e2ca1dba", featured: true, days: 9, about: "Oreo came in when his owner moved abroad. He likes a sunny window, a predictable routine and a chin scratch in the evening." },
  { key: "bruno", name: "Bruno", species: "Dog", breed: "French Bulldog", age: 2, weight: 12, gender: "Male", color: "Fawn", traits: ["Playful", "Friendly"], kids: true, pets: true, trained: true, shelter: "alfama-animais", img: "1583337130417-3346a1be7dee", featured: true, days: 2, about: "Bruno loves people, other dogs and his hoodie, in that order. Like all flat-faced breeds he struggles in the heat, so summer walks are early or late." },
  { key: "marmalade", name: "Marmalade", species: "Cat", breed: "Domestic Shorthair", age: 3, weight: 5, gender: "Male", color: "Ginger and white", traits: ["Friendly", "Curious"], kids: true, pets: true, trained: true, shelter: "fitzroy-pet-haven", img: "1596854407944-bf87f6fdd49e", featured: true, days: 6, about: "Marmalade greets visitors at the door and will sit on whatever you are reading. Indoor only, as he has no road sense." },
  { key: "biscuit", name: "Biscuit", species: "Dog", breed: "Corgi mix", age: 0.5, weight: 6, gender: "Male", color: "Red and white", traits: ["Playful", "Curious", "Energetic"], kids: true, pets: true, trained: false, neut: false, shelter: "table-bay-welfare", img: "1537151608828-ea2b11777ee8", days: 4, about: "Biscuit is a puppy and acts like one. Toilet training is going well but not finished. He will need puppy classes and someone home for most of the day." },
  { key: "sumo", name: "Sumo", species: "Dog", breed: "French Bulldog", age: 6, weight: 13, gender: "Male", color: "Cream", traits: ["Calm", "Gentle", "Lazy"], kids: true, pets: true, trained: true, shelter: "setagaya-pet-home", img: "1583512603805-3cc6b41f3edb", days: 12, about: "Sumo's ideal day is a walk around the block and a long nap on the cool kitchen floor. Gentle with children and other dogs." },
  { key: "nori", name: "Nori", species: "Cat", breed: "Tabby", age: 2, weight: 4, gender: "Female", color: "Brown tabby", traits: ["Curious", "Playful"], kids: true, pets: false, trained: true, shelter: "setagaya-pet-home", img: "1574158622682-e40e69881006", days: 15, about: "Nori talks to the birds outside her window all day. She prefers to be the only cat." },
  { key: "snow", name: "Snow", species: "Cat", breed: "Maine Coon", age: 4, weight: 6.5, gender: "Female", color: "White", traits: ["Gentle", "Quiet", "Independent"], kids: false, pets: true, trained: true, shelter: "kreuzberg-tierhilfe", img: "1606214174585-fe31582dc6ee", days: 120, about: "Snow is calm and a little reserved with strangers. Her long coat needs brushing a few times a week. A quiet adult home would suit her best." },
  { key: "rocco", name: "Rocco", species: "Dog", breed: "French Bulldog", age: 3, weight: 12, gender: "Male", color: "Blue fawn", traits: ["Friendly", "Playful"], kids: true, pets: true, trained: true, shelter: "red-hook-rescue", img: "1598133894008-61f7fdb8cc3a", days: 7, about: "Rocco was surrendered when his family's building banned dogs. He walks well on a lead and loves the dog park." },
  { key: "sky", name: "Sky", species: "Dog", breed: "Australian Shepherd mix", age: 2, weight: 20, gender: "Female", color: "Blue merle", traits: ["Energetic", "Clever", "Active"], kids: true, pets: true, trained: true, shelter: "vila-amigos", img: "1587300003388-59208cc962cb", days: 10, about: "Sky needs a job. Running, agility or a long hike every day. She would not be happy left alone in a flat." },
  { key: "goldie", name: "Goldie", species: "Dog", breed: "Golden Retriever", age: 1.5, weight: 26, gender: "Female", color: "Golden", traits: ["Gentle", "Friendly", "Playful"], kids: true, pets: true, trained: true, shelter: "fitzroy-pet-haven", img: "1552053831-71594a27632d", status: "ADOPTED", days: 70, about: "Goldie carries something in her mouth everywhere she goes. She has found her family." },
  { key: "kaiser", name: "Kaiser", species: "Dog", breed: "German Shepherd", age: 5, weight: 34, gender: "Male", color: "Black and tan", traits: ["Loyal", "Protective", "Active"], kids: true, pets: false, trained: true, shelter: "kreuzberg-tierhilfe", img: "1589941013453-ec89f33b5e95", status: "PENDING", days: 30, about: "Kaiser is on hold while he recovers from a small operation. He needs an experienced owner and a home without other dogs." },
  { key: "yuki", name: "Yuki", species: "Cat", breed: "British Shorthair", age: 1, weight: 3.8, gender: "Female", color: "White", traits: ["Playful", "Chatty"], kids: true, pets: true, trained: true, shelter: "setagaya-pet-home", img: "1561948955-570b270e7c36", days: 8, about: "Yuki will tell you about her day, loudly. Happy with children and gets on with other cats." },
  { key: "scout", name: "Scout", species: "Dog", breed: "Beagle", age: 3, weight: 11, gender: "Male", color: "Tricolour", traits: ["Curious", "Friendly", "Merry"], kids: true, pets: true, trained: true, shelter: "red-hook-rescue", img: "1543466835-00a7907e9de1", days: 14, about: "Scout follows his nose. He needs a secure garden and recall practice, and he loves every person he meets." },
  { key: "cocoa", name: "Cocoa", species: "Dog", breed: "Labrador Retriever", age: 6, weight: 30, gender: "Female", color: "Chocolate", traits: ["Gentle", "Calm", "Friendly"], kids: true, pets: true, trained: true, shelter: "hackney-rehoming", img: "1518717758536-85ae29035b6d", days: 75, about: "Cocoa is a sensible older Labrador who already knows the house rules. Great with children and other dogs." },
  { key: "tiger", name: "Tiger", species: "Cat", breed: "Tabby", age: 8, weight: 5.2, gender: "Male", color: "Brown tabby", traits: ["Mellow", "Independent"], kids: false, pets: false, trained: true, shelter: "alfama-animais", img: "1495360010541-f48722b34f7d", status: "ADOPTED", days: 95, about: "Tiger spent years on the steps of the old town. He now has a sofa of his own." },
  { key: "leo", name: "Leo", species: "Cat", breed: "Maine Coon mix", age: 3, weight: 6, gender: "Male", color: "Ginger", traits: ["Curious", "Affectionate"], kids: true, pets: true, trained: true, shelter: "ngong-road-rescue", img: "1573865526739-10659fec78a5", days: 11, about: "Leo is a big, soft ginger who loves being brushed. He was found as a kitten near Ngong Road." },
  { key: "sunny", name: "Sunny", species: "Cat", breed: "Domestic Shorthair", age: 10, weight: 5.5, gender: "Female", color: "Orange", traits: ["Calm", "Relaxed", "Cuddly"], kids: true, pets: true, trained: true, shelter: "kampung-paws", img: "1519052537078-e6302a4968d4", days: 190, about: "Sunny is a senior lady who wants a warm spot and a kind person. She has a thyroid condition, managed with a daily tablet." },
  { key: "cotton", name: "Cotton", species: "Rabbit", breed: "Domestic rabbit", age: 1, weight: 2, gender: "Female", color: "White", traits: ["Gentle", "Curious"], kids: true, pets: true, trained: true, shelter: "tiong-bahru-animal-house", img: "1585110396000-c9ffd4e4b308", days: 6, about: "Cotton is litter trained and loves exploring. Rabbits are social, so we would love her to go to a home with another rabbit." },
  { key: "butterscotch", name: "Butterscotch", species: "Rabbit", breed: "Holland Lop", age: 2, weight: 1.8, gender: "Male", color: "Fawn", traits: ["Calm", "Cuddly"], kids: true, pets: true, trained: true, shelter: "hackney-rehoming", img: "1452857297128-d9c29adba80b", days: 16, about: "Butterscotch is unusually relaxed about being handled. He needs space to run every day, not just a hutch." },
  { key: "peanut", name: "Peanut", species: "Small pet", breed: "Syrian hamster", age: 0.5, weight: 0.15, gender: "Male", color: "Golden", traits: ["Curious"], kids: true, pets: false, trained: false, vacc: false, neut: false, shelter: "kampung-paws", img: "1425082661705-1834bfd09dca", days: 2, about: "Peanut is awake in the evening and asleep all day. Syrian hamsters live alone, so he needs his own large cage." },
  { key: "kiko", name: "Kiko", species: "Bird", breed: "Parakeet", age: 3, weight: 0.06, gender: "Male", color: "Green", traits: ["Chatty", "Social"], kids: true, pets: false, trained: false, vacc: false, neut: false, shelter: "vila-amigos", img: "1552728089-57bdde30beb3", days: 13, about: "Kiko was rescued from illegal trade. He is healthy, very vocal and needs time out of his cage every day." },
  { key: "hazel", name: "Hazel", species: "Dog", breed: "Duck Tolling Retriever", age: 4, weight: 20, gender: "Female", color: "Red", traits: ["Active", "Adventurous", "Friendly"], kids: true, pets: true, trained: true, shelter: "table-bay-welfare", img: "1530281700549-e82e7bf110d6", days: 9, about: "Hazel would swim all day if you let her. Ideal for an outdoorsy family who goes to the beach at weekends." },
  { key: "honey", name: "Honey", species: "Dog", breed: "Golden Retriever mix", age: 0.3, weight: 7, gender: "Female", color: "Golden", traits: ["Playful", "Gentle"], kids: true, pets: true, trained: false, neut: false, shelter: "ngong-road-rescue", img: "1507146426996-ef05306b995a", days: 1, about: "Honey is one of a litter of four found by a school. She will grow to about 25 kg." },
  { key: "ziggy", name: "Ziggy", species: "Dog", breed: "Poodle mix", age: 2, weight: 9, gender: "Male", color: "Silver", traits: ["Playful", "Energetic"], kids: true, pets: true, trained: true, shelter: "fitzroy-pet-haven", img: "1534361960057-19889db9621e", days: 5, about: "Ziggy has springs for legs. He does not shed much, which suits people with mild allergies." },
  { key: "patch", name: "Patch", species: "Dog", breed: "Mixed breed", age: 4, weight: 22, gender: "Male", color: "Black and white", traits: ["Friendly", "Loyal", "Playful"], kids: true, pets: true, trained: true, shelter: "ngong-road-rescue", img: "1477884213360-7e9d7dcc1e48", days: 19, about: "Patch has never met a person he did not like. He is fully house trained and rides well in the car." },
  { key: "rusty", name: "Rusty", species: "Dog", breed: "Retriever mix", age: 3, weight: 21, gender: "Male", color: "Red", traits: ["Friendly", "Active"], kids: true, pets: true, trained: true, shelter: "alfama-animais", img: "1544568100-847a948585b9", days: 22, about: "Rusty loves a ball, a stick or anything else you are willing to throw." },
  { key: "pebble", name: "Pebble", species: "Cat", breed: "Tabby", age: 0.3, weight: 1.2, gender: "Male", color: "Silver tabby", traits: ["Playful", "Curious"], kids: true, pets: true, trained: true, neut: false, shelter: "table-bay-welfare", img: "1529778873920-4da4926a72c2", days: 3, about: "Pebble is the boldest of his litter and the first to the food bowl." },
  { key: "miso-mochi", name: "Miso and Mochi", species: "Small pet", breed: "Guinea pigs, bonded pair", age: 1.5, weight: 1, gender: "Unknown", color: "Brown and white", traits: ["Social", "Gentle"], kids: true, pets: false, trained: false, vacc: false, neut: false, shelter: "kreuzberg-tierhilfe", img: "1548767797-d8c844163c4c", days: 7, about: "Miso and Mochi are a bonded pair and will only be adopted together. They whistle when the fridge opens." },
  { key: "bean", name: "Bean", species: "Dog", breed: "Golden Retriever", age: 0.25, weight: 6, gender: "Male", color: "Cream", traits: ["Playful", "Curious"], kids: true, pets: true, trained: false, neut: false, shelter: "kampung-paws", img: "1591160690555-5debfba289f0", days: 0, about: "Bean arrived this week. He is three months old and will need puppy training and patience." },
  { key: "clover", name: "Clover", species: "Rabbit", breed: "Mini Lop", age: 1, weight: 1.6, gender: "Female", color: "White and fawn", traits: ["Curious", "Playful"], kids: true, pets: true, trained: true, shelter: "tiong-bahru-animal-house", img: "1535241749838-299277b6305f", days: 10, about: "Clover does zoomies around the garden every morning. Already spayed and vaccinated." },
  { key: "hugo", name: "Hugo", species: "Rabbit", breed: "Netherland Dwarf", age: 3, weight: 1.1, gender: "Male", color: "Agouti", traits: ["Shy", "Calm"], kids: false, pets: true, trained: true, shelter: "setagaya-pet-home", img: "1589952283406-b53a7d1347e8", days: 96, about: "Hugo is shy at first and needs a quiet home where he can come to you in his own time." },
  { key: "ash", name: "Ash", species: "Cat", breed: "Tabby", age: 6, weight: 4.6, gender: "Male", color: "Grey tabby", traits: ["Calm", "Independent"], kids: false, pets: true, trained: true, shelter: "red-hook-rescue", img: "1478098711619-5ab0b478d6e6", days: 140, about: "Ash is a quiet observer. He likes company but not being picked up." },
  { key: "willow", name: "Willow", species: "Cat", breed: "Tabby and white", age: 0.5, weight: 2, gender: "Female", color: "Brown tabby and white", traits: ["Shy", "Curious"], kids: false, pets: true, trained: true, neut: false, shelter: "table-bay-welfare", img: "1535268647677-300dbf3d78d1", days: 12, about: "Willow is warming up to people slowly. A calm home with an older, friendly cat would help her confidence." },
  { key: "blue", name: "Blue", species: "Cat", breed: "Siamese mix", age: 11, weight: 4.2, gender: "Male", color: "Seal point", traits: ["Chatty", "Affectionate", "Calm"], kids: false, pets: false, trained: true, shelter: "kampung-paws", img: "1472491235688-bdc81a63246e", days: 160, about: "Blue is a senior with a lot to say. His owner went into care, and he has waited longer than anyone here. He wants a quiet home, a warm lap and no other cats." },
  { key: "buddy", name: "Buddy", species: "Dog", breed: "Labrador mix", age: 9, weight: 28, gender: "Male", color: "Yellow", traits: ["Gentle", "Calm", "Loyal"], kids: true, pets: true, trained: true, shelter: "table-bay-welfare", img: "1592754862816-1a21a4ea2281", days: 210, about: "Buddy is grey around the muzzle and slow on the stairs, but he still brings you his lead every morning. People walk past him for the puppies. He would make someone a very easy friend." },
  { key: "teddy", name: "Teddy", species: "Dog", breed: "Golden Retriever mix", age: 0.3, weight: 6, gender: "Male", color: "Cream", traits: ["Playful", "Curious", "Friendly"], kids: true, pets: true, trained: false, neut: false, shelter: "vila-amigos", img: "1600804340584-c7db2eacf0bf", featured: true, days: 2, about: "Teddy is a fluffy puppy who has just finished his first vaccines. He will need training, chew toys and someone home for most of the day." },
  { key: "button", name: "Button", species: "Cat", breed: "Domestic Shorthair", age: 0.25, weight: 1, gender: "Female", color: "Tabby and white", traits: ["Playful", "Cuddly"], kids: true, pets: true, trained: true, neut: false, shelter: "fitzroy-pet-haven", img: "1533743983669-94fa5c4338ec", featured: true, days: 4, about: "Button is tiny, fearless and purrs the moment you pick her up. She is used to children and a friendly dog." },
  { key: "domino", name: "Domino", species: "Dog", breed: "Jack Russell mix", age: 2, weight: 8, gender: "Male", color: "White and black", traits: ["Friendly", "Playful"], kids: true, pets: true, trained: true, shelter: "red-hook-rescue", img: "1601758124510-52d02ddb7cbd", status: "ADOPTED", days: 40, about: "Domino found his people. He now has a sofa, two humans and a lot of tennis balls." },
  { key: "maple", name: "Maple", species: "Dog", breed: "Golden Retriever", age: 3, weight: 27, gender: "Female", color: "Golden", traits: ["Gentle", "Friendly"], kids: true, pets: true, trained: true, shelter: "kampung-paws", img: "1558788353-f76d92427f16", status: "ADOPTED", days: 45, about: "Maple has gone home to a family with a garden and two very happy children." },
  { key: "luna", name: "Luna", species: "Cat", breed: "Tabby", age: 2, weight: 3.9, gender: "Female", color: "Brown tabby", traits: ["Shy", "Cuddly"], kids: false, pets: true, trained: true, shelter: "hackney-rehoming", img: "1494256997604-768d1f608cac", status: "ADOPTED", days: 50, about: "Luna was the shyest cat in the cattery. She now has a home and a favourite blanket." },
  { key: "noodle", name: "Noodle", species: "Dog", breed: "Dachshund mix", age: 4, weight: 7, gender: "Male", color: "Red", traits: ["Funny", "Affectionate"], kids: true, pets: true, trained: true, shelter: "fitzroy-pet-haven", img: "1588943211346-0908a1fb0b01", status: "ADOPTED", days: 55, about: "Noodle has gone home and is reportedly in charge of the garden." },
  { key: "pearl", name: "Pearl", species: "Cat", breed: "Domestic Shorthair", age: 0.4, weight: 1.8, gender: "Female", color: "White", traits: ["Playful", "Curious"], kids: true, pets: true, trained: true, shelter: "kreuzberg-tierhilfe", img: "1520315342629-6ea920342047", status: "ADOPTED", days: 60, about: "Pearl has found a home with a calm older cat to learn from." },
  { key: "bonnie-clyde", name: "Bonnie and Clyde", species: "Dog", breed: "Labradoodle and Labrador, bonded pair", age: 5, weight: 25, gender: "Unknown", color: "Cream and black", traits: ["Loyal", "Friendly"], kids: true, pets: true, trained: true, shelter: "setagaya-pet-home", img: "1504595403659-9088ce801e29", status: "ADOPTED", days: 70, about: "Bonnie and Clyde were adopted together, as they should be." },
  { key: "basil", name: "Basil", species: "Cat", breed: "Tabby", age: 7, weight: 5, gender: "Male", color: "Brown tabby", traits: ["Calm", "Independent"], kids: true, pets: false, trained: true, shelter: "alfama-animais", img: "1517451330947-7809dead78d5", status: "ADOPTED", days: 80, about: "Basil has a home with a basket in every room." },
  { key: "cloud", name: "Cloud", species: "Dog", breed: "Samoyed", age: 3, weight: 21, gender: "Female", color: "White", traits: ["Friendly", "Active"], kids: true, pets: true, trained: true, shelter: "table-bay-welfare", img: "1596492784531-6e6eb5ea9993", status: "ADOPTED", days: 85, about: "Cloud now runs on the beach every morning with her new family." },
  { key: "pip", name: "Pip", species: "Cat", breed: "Domestic Shorthair", age: 2, weight: 4.1, gender: "Male", color: "Tabby and white", traits: ["Chatty", "Friendly"], kids: true, pets: true, trained: true, shelter: "ngong-road-rescue", img: "1543852786-1cf6624b9987", status: "ADOPTED", days: 90, about: "Pip went home and still greets everyone at the door." },
  { key: "toby", name: "Toby", species: "Dog", breed: "Labrador Retriever", age: 1, weight: 24, gender: "Male", color: "Yellow", traits: ["Playful", "Friendly", "Energetic"], kids: true, pets: true, trained: true, shelter: "vila-amigos", img: "1537204696486-967f1b7198c8", status: "ADOPTED", days: 100, about: "Toby has a family who runs, swims and takes him everywhere." },
];

const people = [
  { key: "sarah", email: "admin@pawsible.com", name: "Sarah Mitchell", role: "ADMIN" as const, pw: "admin123", bio: "Adoption manager." },
  { key: "james", email: "mod@pawsible.com", name: "James Rivera", role: "MODERATOR" as const, pw: "admin123", bio: "Volunteer coordinator." },
  { key: "alice", email: "alice@example.com", name: "Alice Chen", role: "ADOPTER" as const, pw: "user123", bio: "First-time adopter. Works from home." },
  { key: "bob", email: "bob@example.com", name: "Bob Thompson", role: "ADOPTER" as const, pw: "user123" },
  { key: "cara", email: "cara@example.com", name: "Cara Williams", role: "ADOPTER" as const, pw: "user123", bio: "Two calm senior cats at home." },
  { key: "haruto", email: "haruto@example.com", name: "Haruto Sato", role: "ADOPTER" as const, pw: "user123" },
  { key: "aisyah", email: "aisyah@example.com", name: "Nur Aisyah Rahman", role: "ADOPTER" as const, pw: "user123" },
  { key: "lucas", email: "lucas@example.com", name: "Lucas Ferreira", role: "ADOPTER" as const, pw: "user123" },
  { key: "amara", email: "amara@example.com", name: "Amara Okafor", role: "ADOPTER" as const, pw: "user123" },
  { key: "jordan", email: "jordan@example.com", name: "Jordan Brooks", role: "ADOPTER" as const, pw: "user123" },
  { key: "farah", email: "farah@example.com", name: "Farah Aziz", role: "ADOPTER" as const, pw: "user123" },
  { key: "oliver", email: "oliver@example.com", name: "Oliver Hughes", role: "ADOPTER" as const, pw: "user123" },
  { key: "priya", email: "priya@example.com", name: "Priya Nair", role: "ADOPTER" as const, pw: "user123" },
  { key: "emma", email: "emma@example.com", name: "Emma Schulz", role: "ADOPTER" as const, pw: "user123" },
  { key: "kenji", email: "kenji@example.com", name: "Kenji Watanabe", role: "ADOPTER" as const, pw: "user123" },
  { key: "sofia", email: "sofia@example.com", name: "Sofia Martins", role: "ADOPTER" as const, pw: "user123" },
  { key: "thandi", email: "thandi@example.com", name: "Thandi Mokoena", role: "ADOPTER" as const, pw: "user123" },
  { key: "daniel", email: "daniel@example.com", name: "Daniel Mwangi", role: "ADOPTER" as const, pw: "user123" },
  { key: "ana", email: "ana@example.com", name: "Ana Ribeiro", role: "ADOPTER" as const, pw: "user123" },
];

type SeedRequest = { id: string; who: string; pet: string; status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED"; days: number; decided?: number; homeType: string; hasYard: boolean; message: string; experience?: string; note?: string };

const requests: SeedRequest[] = [
  { id: "seed-req-01", who: "alice", pet: "mango", status: "PENDING", days: 2, homeType: "Apartment", hasYard: false, message: "I work from home in a quiet flat and would love a calm companion for walks around the park.", experience: "Grew up with dogs, first dog of my own." },
  { id: "seed-req-02", who: "cara", pet: "mango", status: "PENDING", days: 1, homeType: "House", hasYard: true, message: "Our cats are calm and used to dogs. Mango sounds like he would fit right in with us.", experience: "Twenty years with cats, ten with dogs." },
  { id: "seed-req-03", who: "cara", pet: "oreo", status: "PENDING", days: 4, homeType: "House", hasYard: true, message: "Oreo would have a sunny room and two quiet older cats for company." },
  { id: "seed-req-04", who: "bob", pet: "goldie", status: "APPROVED", days: 66, decided: 60, homeType: "House", hasYard: true, message: "We have a fenced garden and two kids who are desperate for a dog to play with.", note: "Lovely home visit. Good luck, Goldie." },
  { id: "seed-req-05", who: "aisyah", pet: "goldie", status: "REJECTED", days: 65, decided: 60, homeType: "Condo", hasYard: false, message: "I run every morning and would love a running partner.", note: "Another family was chosen for this pet." },
  { id: "seed-req-06", who: "haruto", pet: "tiger", status: "APPROVED", days: 30, decided: 24, homeType: "Apartment", hasYard: false, message: "A quiet flat, no other pets, and a big window seat for an older cat.", note: "Perfect match for Tiger." },
  { id: "seed-req-07", who: "alice", pet: "snow", status: "CANCELLED", days: 30, decided: 28, homeType: "Apartment", hasYard: false, message: "Snow looks like the calmest cat in the world and would suit my flat." },
  { id: "seed-req-08", who: "lucas", pet: "sky", status: "PENDING", days: 3, homeType: "House", hasYard: true, message: "I hike every weekend and run during the week. Sky would never be bored.", experience: "Had a Border Collie for 12 years." },
  { id: "seed-req-09", who: "amara", pet: "patch", status: "PENDING", days: 5, homeType: "House", hasYard: true, message: "Our family has a big garden and we are home most of the day." },
  { id: "seed-req-10", who: "aisyah", pet: "kiwi", status: "PENDING", days: 0, homeType: "Condo", hasYard: false, message: "Kiwi would have my older cat Comel to play with. They would be great friends." },
  { id: "seed-req-11", who: "haruto", pet: "sumo", status: "REJECTED", days: 40, decided: 35, homeType: "Apartment", hasYard: false, message: "I would love to give Sumo a calm home.", note: "Sumo needs a home where someone is in during the day." },
];

function activityExtra() {
  const rows: (typeof activity)[number][] = [];
  adoptions.forEach(([who, pet, req, dec, , , , story], i) => {
    rows.push(
      { who, type: "PROFILE_COMPLETE", points: 50, days: req + 3 },
      { who, type: "FIRST_REQUEST", points: 100, days: req },
      { who, type: "REQUEST_APPROVED", points: 200, days: dec, meta: { requestId: `seed-req-a${i + 1}`, petId: pet } },
      { who, type: "REVIEW_LEFT", points: 25, days: story, meta: { petId: pet } },
    );
    // Some people come back more often than others, so the ranking is not a tie.
    const visits = [14, 9, 22, 5, 17, 11, 3, 26, 8, 12][i] ?? 0;
    for (let d = 1; d <= visits; d++) rows.push({ who, type: "DAILY_VISIT", points: 5, days: d });
  });
  return rows;
}

const activity: { who: string; type: Prisma.ActivityLogCreateManyInput["type"]; points: number; days: number; meta?: Record<string, string> }[] = [
  { who: "alice", type: "PROFILE_COMPLETE", points: 50, days: 40 },
  { who: "alice", type: "FIRST_REQUEST", points: 100, days: 30 },
  { who: "alice", type: "PET_FAVORITED", points: 10, days: 6, meta: { petId: "pepper" } },
  { who: "alice", type: "PET_FAVORITED", points: 10, days: 1, meta: { petId: "kiwi" } },
  { who: "bob", type: "PROFILE_COMPLETE", points: 50, days: 70 },
  { who: "bob", type: "FIRST_REQUEST", points: 100, days: 66 },
  { who: "bob", type: "REQUEST_APPROVED", points: 200, days: 60, meta: { requestId: "seed-req-04", petId: "goldie" } },
  { who: "bob", type: "REVIEW_LEFT", points: 25, days: 20, meta: { petId: "goldie" } },
  { who: "cara", type: "PROFILE_COMPLETE", points: 50, days: 50 },
  { who: "cara", type: "FIRST_REQUEST", points: 100, days: 4 },
  { who: "haruto", type: "PROFILE_COMPLETE", points: 50, days: 100 },
  { who: "haruto", type: "FIRST_REQUEST", points: 100, days: 30 },
  { who: "haruto", type: "REQUEST_APPROVED", points: 200, days: 24, meta: { requestId: "seed-req-06", petId: "tiger" } },
  { who: "haruto", type: "REVIEW_LEFT", points: 25, days: 8, meta: { petId: "tiger" } },
  { who: "aisyah", type: "PROFILE_COMPLETE", points: 50, days: 70 },
  { who: "aisyah", type: "FIRST_REQUEST", points: 100, days: 65 },
  { who: "lucas", type: "PROFILE_COMPLETE", points: 50, days: 9 },
  { who: "lucas", type: "FIRST_REQUEST", points: 100, days: 3 },
  { who: "amara", type: "PROFILE_COMPLETE", points: 50, days: 12 },
  { who: "amara", type: "FIRST_REQUEST", points: 100, days: 5 },
];


const adoptions = [
  ["jordan", "domino", 9, 3, "Apartment", false, "We both work hybrid and walk in Prospect Park every day. A small dog who likes people would be perfect.", 1, "Domino has met every neighbour on our block and decided they are all his friends. He sleeps between us and steals socks. Best decision we ever made."],
  ["farah", "maple", 12, 6, "House", true, "We have a garden, two kids aged 7 and 10 and my mother at home during the day.", 2, "Maple waits by the gate every afternoon for the school bus. My kids read to her at night and she falls asleep halfway through every story."],
  ["oliver", "luna", 15, 9, "Apartment", false, "Quiet flat, I work from home, and I am happy to give a shy cat all the time she needs.", 4, "Luna hid under the bed for the first four days. On day five she climbed onto my desk during a meeting and has been there ever since."],
  ["priya", "noodle", 20, 13, "House", true, "Small fenced garden, no stairs, and I have had dachshunds before.", 6, "Noodle has taken over the sunny spot in the kitchen and barks at exactly one pigeon. We love him to bits."],
  ["emma", "pearl", 24, 17, "Apartment", false, "My older cat Fritz is very gentle and has lived with kittens before.", 10, "Pearl follows Fritz everywhere, copying everything he does. He pretends to be annoyed but grooms her every evening."],
  ["kenji", "bonnie-clyde", 30, 21, "House", true, "We have room for two dogs and I would never want to split a bonded pair.", 12, "Bonnie and Clyde do everything together, including stealing the same slipper. Our neighbours call them the twins."],
  ["sofia", "basil", 36, 28, "Apartment", false, "A calm older cat would suit our flat and our routine.", 18, "Basil has claimed a basket in every room. He is the calmest member of the family and sits with my grandmother while she reads."],
  ["thandi", "cloud", 44, 35, "House", true, "We live near the beach and run every morning.", 22, "Cloud runs on the beach with us every morning and then sleeps until lunch. She has completely changed our routine, for the better."],
  ["daniel", "pip", 50, 42, "Apartment", false, "First cat for us, we have read everything and set up a quiet room.", 30, "Pip greets everyone at the door and tells them about his day. Our first cat, and definitely not our last."],
  ["ana", "toby", 58, 50, "House", true, "We hike every weekend and have a big garden.", 36, "Toby has been on twelve hikes with us and swam in every river he could find. He is the happiest dog I know."],
] as const;

async function main() {
  const hashes = { admin123: await bcrypt.hash("admin123", 12), user123: await bcrypt.hash("user123", 12) };

  const users: Record<string, string> = {};
  for (const p of people) {
    const u = await prisma.user.upsert({
      where: { email: p.email },
      update: { name: p.name, role: p.role },
      create: { email: p.email, name: p.name, role: p.role, bio: p.bio, passwordHash: hashes[p.pw as keyof typeof hashes] },
    });
    users[p.key] = u.id;
  }

  const shelterIds: Record<string, string> = {};
  for (const s of shelters) {
    const row = await prisma.shelter.upsert({ where: { slug: s.slug }, update: s, create: s });
    shelterIds[s.slug] = row.id;
  }

  const petIds: Record<string, string> = {};
  for (const p of pets) {
    const id = `seed-pet-${p.key}`;
    const data: Prisma.PetUncheckedUpdateInput & Prisma.PetUncheckedCreateInput = {
      name: p.name, species: p.species, breed: p.breed, age: p.age, weight: p.weight, gender: p.gender, color: p.color,
      photoUrl: photo(p.img), photos: [photo(p.img)], description: p.about, traits: p.traits,
      vaccinated: p.vacc ?? true, neutered: p.neut ?? true, houseTrained: p.trained, goodWithKids: p.kids, goodWithPets: p.pets,
      featured: p.featured ?? false, status: p.status ?? "AVAILABLE", locationId: shelterIds[p.shelter],
      shelterId: p.key.length % 2 ? users.sarah : users.james,
    };
    await prisma.pet.upsert({ where: { id }, update: { ...data, createdAt: daysAgo(p.days) }, create: { id, ...data, createdAt: daysAgo(p.days) } });
    petIds[p.key] = id;
  }

  for (const [i, [who, pet, req, dec, homeType, hasYard, message]] of adoptions.entries()) {
    requests.push({ id: `seed-req-a${i + 1}`, who, pet, status: "APPROVED", days: req, decided: dec, homeType, hasYard, message, note: "Lovely home. Enjoy every day together." });
  }
  activity.push(...activityExtra());

  for (const r of requests) {
    const data = {
      userId: users[r.who], petId: petIds[r.pet], status: r.status, message: r.message, experience: r.experience,
      homeType: r.homeType, hasYard: r.hasYard, reviewNote: r.note, requestDate: daysAgo(r.days),
      decidedAt: r.decided != null ? daysAgo(r.decided) : null,
      decidedById: r.decided != null && r.status !== "CANCELLED" ? users.sarah : null,
    };
    await prisma.adoptionRequest.upsert({ where: { id: r.id }, update: data, create: { id: r.id, ...data } });
  }

  // Points always equal the sum of the activity log, so the ranking can be checked.
  const seededUsers = Object.values(users);
  await prisma.activityLog.deleteMany({ where: { userId: { in: seededUsers } } });
  await prisma.activityLog.createMany({
    data: activity.map((a) => ({
      userId: users[a.who], type: a.type, points: a.points, description: a.type, createdAt: daysAgo(a.days),
      metadata: a.meta ? Object.fromEntries(Object.entries(a.meta).map(([k, v]) => [k, k === "petId" ? petIds[v] : v])) : {},
    })),
  });
  const tiers = [[1200, "pawsible-legend"], [750, "shelter-champion"], [400, "home-hero"], [150, "kind-heart"], [0, "new-friend"]] as const;
  for (const key of Object.keys(users)) {
    const points = activity.filter((a) => a.who === key).reduce((s, a) => s + a.points, 0);
    await prisma.user.update({ where: { id: users[key] }, data: { points, rewardTier: tiers.find(([min]) => points >= min)![1] } });
  }

  const updates: { id: string; who: string; pet: string; days: number; comment: string }[] = [
    { id: "seed-update-goldie", who: "bob", pet: "goldie", days: 20, comment: "Goldie has settled in brilliantly. She sleeps at the foot of our son's bed and still carries a toy everywhere. Thank you for matching us." },
    { id: "seed-update-tiger", who: "haruto", pet: "tiger", days: 8, comment: "Tiger took a week to come out from under the sofa. Now he owns the window seat and greets me every evening." },
  ];
  updates.push(...adoptions.map(([who, pet, , , , , , days, comment]) => ({ id: `seed-update-${pet}`, who, pet, days, comment })));
  for (const u of updates) {
    const data = { userId: users[u.who], petId: petIds[u.pet], comment: u.comment, createdAt: daysAgo(u.days) };
    await prisma.review.upsert({ where: { id: u.id }, update: data, create: { id: u.id, ...data } });
  }

  for (const [who, pet] of [["alice", "pepper"], ["alice", "kiwi"], ["cara", "oreo"], ["cara", "snow"]]) {
    await prisma.favorite.upsert({
      where: { userId_petId: { userId: users[who], petId: petIds[pet] } },
      update: {},
      create: { userId: users[who], petId: petIds[pet] },
    });
  }

  const counts = await Promise.all([prisma.shelter.count(), prisma.pet.count(), prisma.adoptionRequest.count()]);
  console.log(`Seeded ${counts[0]} shelters, ${counts[1]} pets, ${counts[2]} applications.`);
  console.log("Demo sign-in: admin@pawsible.com / admin123, mod@pawsible.com / admin123, alice@example.com / user123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
