const fs = require('fs');

let code = fs.readFileSync('components/tournaments/tournament-feed-client.tsx', 'utf-8');

// Import EmptyState
if (!code.includes('import { EmptyState }')) {
  code = 'import { EmptyState } from "@/components/ui/empty-state";\n' + code;
}
if (!code.includes('import { branding }')) {
  code = 'import { branding } from "@/config/branding";\n' + code;
}

// Replace Skullbreaker filter label with branding.shortName
code = code.replace(/SkullBreaker \(\{initialTournaments\.filter/g, '${branding.shortName} ({initialTournaments.filter');

// Replace empty state
const emptyStateOld = `{filteredTournaments.length === 0 ? (
        <div className="text-center py-16 sm:py-24 px-4 bg-zinc-900/40 border border-zinc-800 rounded-2xl">
          <Trophy className="h-12 w-12 sm:h-16 sm:w-16 text-zinc-600 mx-auto mb-3 sm:mb-4" />
          <h2 className="text-xl sm:text-2xl font-bold uppercase text-white mb-2">No Matches Found</h2>
          <p className="text-zinc-500 font-sans text-xs sm:text-sm">
            {searchQuery ? \`No tournaments matching "\${searchQuery}"\` : "No tournaments available for this category."}
          </p>
        </div>
      ) : (`;

const emptyStateNew = `{filteredTournaments.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title={searchQuery ? "No Matches Found" : "No Active Tournaments"}
          description={
            searchQuery
              ? \`No tournaments found matching "\${searchQuery}". Try searching for another title, game, or organization.\`
              : "There are currently no scheduled public tournaments in this category. Be the first to host an event for your community!"
          }
          actionLabel="Host a Tournament"
          actionHref="/org"
          secondaryLabel={searchQuery ? "Clear Search" : undefined}
          onAction={searchQuery ? () => setSearchQuery("") : undefined}
        />
      ) : (`;

code = code.replace(emptyStateOld, emptyStateNew);

fs.writeFileSync('components/tournaments/tournament-feed-client.tsx', code, 'utf-8');
console.log('Successfully updated tournament-feed-client.tsx with EmptyState');

