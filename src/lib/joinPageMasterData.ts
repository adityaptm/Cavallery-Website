import { query, isMySqlConfigured } from "@/lib/mysql";
import {
  DEFAULT_JOIN_PAGE_MASTER_DATA,
  type JoinPageMasterData,
} from "@/lib/joinPageDefaults";

export * from "@/lib/joinPageDefaults";

let tableEnsured = false;

async function ensureJoinMasterDataTable(): Promise<void> {
  if (!isMySqlConfigured() || tableEnsured) return;

  try {
    await query(`
      CREATE TABLE IF NOT EXISTS \`join_page_master_data\` (
        \`id\` INT PRIMARY KEY,
        \`config_json\` LONGTEXT NOT NULL,
        \`updated_by\` VARCHAR(100) NULL,
        \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    tableEnsured = true;
  } catch (err: any) {
    console.warn("[ensureJoinMasterDataTable] notice:", err?.message);
  }
}

export async function getJoinPageMasterData(): Promise<JoinPageMasterData> {
  if (!isMySqlConfigured()) return DEFAULT_JOIN_PAGE_MASTER_DATA;

  try {
    await ensureJoinMasterDataTable();
    const rows = await query<any[]>(
      "SELECT `config_json` FROM `join_page_master_data` WHERE `id` = 1 LIMIT 1"
    );

    if (rows && rows.length > 0 && rows[0]?.config_json) {
      const parsed = JSON.parse(rows[0].config_json);
      const hasOldEmojis =
        Array.isArray(parsed.selectionSteps) &&
        parsed.selectionSteps.some((s: any) => !s?.icon || !String(s.icon).includes("bx"));
      const hasOldCasualCopy =
        Array.isArray(parsed.requirements) &&
        typeof parsed.requirements[0] === "string" &&
        parsed.requirements[0].startsWith("Punya akun LINE aktif");

      const hasOldTeknologi =
        Array.isArray(parsed.divisions) &&
        parsed.divisions.some(
          (d: any) =>
            String(d?.id || "").toLowerCase() === "teknologi" ||
            String(d?.name || "").toLowerCase() === "teknologi"
        );
      const missingKasReq =
        Array.isArray(parsed.requirements) &&
        !parsed.requirements.some((r: string) => r.toLowerCase().includes("uang kas"));

      const missingKasNominal =
        !parsed.kasNominalNote &&
        Array.isArray(parsed.requirements) &&
        parsed.requirements.some((r: string) => r.includes("Nominal akan diinformasikan"));

      const missingCategorizedReqs =
        !Array.isArray(parsed.adminRequirements) ||
        !Array.isArray(parsed.memberRequirements) ||
        !Array.isArray(parsed.volunteerRequirements);

      const isOldDivisionsSchema =
        Array.isArray(parsed.divisions) &&
        (!parsed.divisions.some((d: any) => d?.id === "web-it") ||
          !parsed.divisions.some((d: any) => d?.id === "desain-ilustrasi") ||
          !parsed.divisions.some((d: any) => d?.id === "humas"));

      // Automatically migrate legacy emoji / casual / old division schema / missing categorized reqs
      if (
        hasOldEmojis ||
        hasOldCasualCopy ||
        hasOldTeknologi ||
        missingKasReq ||
        missingKasNominal ||
        missingCategorizedReqs ||
        isOldDivisionsSchema
      ) {
        await saveJoinPageMasterData(DEFAULT_JOIN_PAGE_MASTER_DATA, "system-migrate");
        return DEFAULT_JOIN_PAGE_MASTER_DATA;
      }

      return {
        adminTitle:
          typeof parsed.adminTitle === "string" && parsed.adminTitle.trim()
            ? parsed.adminTitle
            : DEFAULT_JOIN_PAGE_MASTER_DATA.adminTitle,
        kasNominalNote:
          typeof parsed.kasNominalNote === "string"
            ? parsed.kasNominalNote
            : DEFAULT_JOIN_PAGE_MASTER_DATA.kasNominalNote,
        disabledRoles: Array.isArray(parsed.disabledRoles)
          ? parsed.disabledRoles.filter((x: any) => typeof x === "string")
          : [],
        requirements: Array.isArray(parsed.requirements)
          ? parsed.requirements
          : DEFAULT_JOIN_PAGE_MASTER_DATA.requirements,
        adminRequirements: Array.isArray(parsed.adminRequirements)
          ? parsed.adminRequirements
          : DEFAULT_JOIN_PAGE_MASTER_DATA.adminRequirements,
        memberRequirements: Array.isArray(parsed.memberRequirements)
          ? parsed.memberRequirements
          : DEFAULT_JOIN_PAGE_MASTER_DATA.memberRequirements,
        volunteerRequirements: Array.isArray(parsed.volunteerRequirements)
          ? parsed.volunteerRequirements
          : DEFAULT_JOIN_PAGE_MASTER_DATA.volunteerRequirements,
        divisions: Array.isArray(parsed.divisions)
          ? parsed.divisions
          : DEFAULT_JOIN_PAGE_MASTER_DATA.divisions,
        selectionSteps: Array.isArray(parsed.selectionSteps)
          ? parsed.selectionSteps
          : DEFAULT_JOIN_PAGE_MASTER_DATA.selectionSteps,
        faqGroups: Array.isArray(parsed.faqGroups)
          ? parsed.faqGroups
          : DEFAULT_JOIN_PAGE_MASTER_DATA.faqGroups,
      };
    }

    await saveJoinPageMasterData(DEFAULT_JOIN_PAGE_MASTER_DATA, "system");
  } catch (err: any) {
    console.warn("[getJoinPageMasterData] fallback to default:", err?.message);
  }

  return DEFAULT_JOIN_PAGE_MASTER_DATA;
}

export async function saveJoinPageMasterData(
  data: JoinPageMasterData,
  updatedBy = "Admin"
): Promise<void> {
  if (!isMySqlConfigured()) return;
  await ensureJoinMasterDataTable();
  await query(
    `INSERT INTO \`join_page_master_data\` (\`id\`, \`config_json\`, \`updated_by\`)
     VALUES (1, ?, ?)
     ON DUPLICATE KEY UPDATE
       \`config_json\` = VALUES(\`config_json\`),
       \`updated_by\` = VALUES(\`updated_by\`)`,
    [JSON.stringify(data), updatedBy]
  );
}
