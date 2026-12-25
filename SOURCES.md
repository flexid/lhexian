# Data sources and licences

The Lhexian lexicon on this site was built with the help of open lexical data. This file is safe to publish.

| Used for | Source | Licence |
|---|---|---|
| Dutch headwords | OpenTaal word list | BSD-2-Clause or CC BY 3.0 |
| Word classes and Dutch definitions (`gloss_nl`) | Open Dutch WordNet | CC BY-SA 4.0 |
| English lookup words, verb classes | Princeton WordNet 3.0 | WordNet License |
| Lookup words in the other languages (`tr`) | Open Multilingual Wordnet 1.4, see below | per wordnet |
| Extra lookup words | Wiktionary-derived data distributed with Open Multilingual Wordnet | CC BY-SA |
| Word frequencies (which compounds to include) | wikipedia-word-frequency (I. Semenov), FrequencyWords (H. Dave) | check the upstream repositories |

Wordnets from Open Multilingual Wordnet 1.4 that supply lookup words:

| Language | Wordnet | Licence | URL |
|---|---|---|---|
| es | Multilingual Central Repository | CC BY 3.0  | http://adimen.si.ehu.es/web/MCR/ |
| fr | WOLF (Wordnet Libre du Français) | CeCILL-C | http://alpage.inria.fr/~sagot/wolf-en.html |
| it | MultiWordNet | CC BY 3.0  | http://multiwordnet.fbk.eu/english/home.php |
| nl | Open Dutch WordNet | CC BY SA 4.0 | http://wordpress.let.vupr.nl/odwn/ |
| pt | OpenWN-PT | CC BY-SA | https://github.com/arademaker/openWordnet-PT |
| sv | Swedish (SALDO) | CC-BY 3.0 | http://spraakbanken.gu.se/eng/resource/wordnet-saldo |

Notes
- Everything that is Lhexian belongs to everyone (CC0 1.0). Third-party material keeps its own licence and lives apart in
  `language/third-party/`: the Dutch definitions (`gloss_nl`, Open Dutch WordNet, CC BY-SA 4.0) and the lookup words (`tr`).
- The list of Dutch headwords was drawn from the OpenTaal word list. Keep that credit when you redistribute the lexicon.
- The lookup words in `tr` were aligned automatically and contain mistakes. Corrections are welcome.
- Licence strings in the second table are copied from the header of each data file; verify them upstream before launch.
