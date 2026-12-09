"""Build preview/index.html (browser preview of the sign-up pages) from preview/template.html and the
same tools/strings_*.py dictionaries the app uses, so the preview always shows the app's real text.
Run:  python tools/gen_preview.py   (from the project root)"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
ns = {}
for f in ["strings_en", "strings_am", "strings_ti", "strings_ar", "strings_om", "strings_so"]:
    exec(open(os.path.join(HERE, f + ".py"), encoding="utf-8").read(), ns)
langs = {"en": ns["EN"], "am": ns["AM"], "ti": ns["TI"], "ar": ns["AR"], "om": ns["OM"], "so": ns["SO"]}
prefixes = ("ob_", "gender_", "cp_", "goal_", "rel_", "reg_", "bio_", "interests", "preview_", "int_", "home_", "tab_", "notif_",
            "set_", "plan_", "reach", "privacy", "ghost_", "read_receipts", "online_status", "blocked_", "unblock", "email_", "logout_",
            "delete_", "reason_", "final_", "deleted_", "theme_", "show_", "edit_", "block", "not_matched", "prematch", "nomatch",
            "report", "unmatch", "opener", "thanks_report", "perk_", "unit_", "plus_", "pay_", "receipt_", "checkout_", "no_one_new")
exact = {"continue_btn", "dd", "mm", "yyyy", "next_preview", "finish_matching", "edit_later", "see_all", "view_all", "start_swiping",
         "km_away", "notifications", "settings", "edit_profile", "safety", "profile_complete", "plus_card_body", "plus_settings_body", "get_plus",
         "language", "appearance", "discovery", "age_range", "verified_only", "not_added", "all_regions", "religion_filter_hint", "maybe_later",
         "code_label", "change_email", "confirm", "send_code", "stay", "return_home", "add_bio", "cancel", "code_sent_to", "demo_code_hint",
         "message", "emoji", "keyboard", "locked_input", "sent_before_match", "you_matched_with", "try_opener", "hey_name",
         "type_message", "view_profile", "safety_toolkit", "whats_going_on", "done", "new_matches", "messages", "search_matches",
         "active_recently", "keep_swiping", "more", "most_popular", "best_value", "birr_amount", "continue_price", "recurring", "copy", "copied", "back_home", "match_percent", "adjust_filters", "rewind",
         "login_email", "log_out", "save", "full_name", "date_of_birth", "job_title", "school", "add_school", "preview_profile"}
data = {code: {k: v for k, v in d.items() if k.startswith(prefixes) or k in exact} for code, d in langs.items()}
tpl = open(os.path.join(ROOT, "preview", "template.html"), encoding="utf-8").read()
out = tpl.replace("/*__STRINGS__*/", json.dumps(data, ensure_ascii=False))
open(os.path.join(ROOT, "preview", "index.html"), "w", encoding="utf-8", newline="\n").write(out)
print("wrote preview/index.html with", len(data["en"]), "strings per language")
