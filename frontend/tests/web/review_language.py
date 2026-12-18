"""Review isolated member reports and verify all four states in both languages."""

import argparse
import os
import re
import secrets
from urllib.parse import urlsplit

from fixtures import call, signup
from playwright.sync_api import expect, sync_playwright


def check(browser, url, width):
    size = {"width": width, "height": 690 if width == 320 else 896}
    member = browser.new_context(viewport=size, locale="vi-VN")
    reviewer = browser.new_context(viewport=size, locale="vi-VN")
    tag = secrets.token_hex(5)
    credentials = {"email": f"coast-{tag}@example.com", "password": secrets.token_urlsafe(22)}
    session = signup(credentials)
    titles = [f"Bờ biển · {letter} {tag}" for letter in "ABCD"]
    ids = {title: call("POST", "/api/reports", session["access_token"], {
        "category": "pollution", "location": "Sơn Trà", "title": title,
        "details": {"severity": "High" if title == titles[0] else "Moderate"},
    })["id"] for title in titles}

    def login(ctx, who):
        page = ctx.new_page()
        page.set_default_timeout(18000)
        page.goto(url + "/?frame=666-4366", wait_until="domcontentloaded")
        page.get_by_test_id("auth-email").fill(who["email"])
        page.get_by_test_id("auth-password").fill(who["password"])
        page.get_by_test_id("auth-submit").click()
        expect(page.get_by_test_id("frame-666:4366")).to_be_visible()
        return page

    try:
        admin = login(
            reviewer, {"email": os.environ["QA_EMAIL"], "password": os.environ["QA_PASSWORD"]}
        )
        admin.goto(url + "/?frame=692-477", wait_until="domcontentloaded")
        admin.get_by_test_id("737:957").click()
        search = admin.get_by_test_id("292:4025")
        search.fill(tag)
        expect(admin.get_by_role("button", name=re.compile(re.escape(titles[0])))).to_be_visible()
        expect(admin.get_by_test_id("report-status-submitted")).to_have_count(1)
        # Opening all pending reports resets both the urgency shortcut and the old search.
        admin.get_by_test_id("292:4035").click()
        admin.get_by_test_id("737:1089").click()
        expect(search).to_have_value("")
        search.fill(tag)
        expect(admin.get_by_test_id("report-status-submitted")).to_have_count(4)
        # The new moderation cards use a text status pill and a chevron.
        pending = admin.get_by_test_id("report-status-submitted")
        expect(pending).to_have_text(["Chờ xét duyệt"] * 4)
        for title in titles:
            row = admin.get_by_role("button", name=re.compile(re.escape(title) + ".*Chờ xét duyệt"))
            expect(row.get_by_test_id("report-status-submitted")).to_be_visible()
            expect(row.locator("svg").last).to_be_visible()
        for title, previous, next_status, heading in [
            (titles[0], "submitted", "reviewing", "Tiếp nhận báo cáo"),
            (titles[0], "reviewing", "resolved", "Đánh dấu đã xử lý"),
            (titles[1], "submitted", "rejected", "Từ chối báo cáo"),
            (titles[2], "submitted", "reviewing", "Tiếp nhận báo cáo"),
        ]:
            admin.get_by_role("button", name=re.compile(re.escape(title))).click()
            details = admin.get_by_test_id("frame-692:816")
            expected = "Chờ xét duyệt" if previous == "submitted" else "Đang xử lý"
            expect(details.get_by_test_id("report-status-" + previous)).to_have_text(expected)
            rejecting = next_status == "rejected"
            admin.get_by_test_id("692:915" if rejecting else "692:912").click()
            sheet = admin.get_by_test_id("frame-689:426" if rejecting else "frame-689:327")
            if rejecting:
                expect(sheet.get_by_test_id("689:475")).to_be_disabled()
                sheet.get_by_role("radio", name="Ảnh không rõ").click()
            sheet_heading = sheet.get_by_role("heading").inner_text()
            submit = sheet.get_by_test_id("689:475" if rejecting else "689:379")
            review_path = "/api/reports/" + ids[title] + "/review"
            rpc = "**" + review_path
            if rejecting:
                # A network interruption must leave the selected reason available for retry.
                def disconnect(route):
                    route.abort("connectionfailed")

                admin.route(rpc, disconnect)
                submit.click()
                expect(sheet.get_by_role("alert")).to_have_text(
                    "Chưa lưu được quyết định. Vui lòng thử lại."
                )
                expect(sheet.get_by_role("radio", name="Ảnh không rõ")).to_be_checked()
                admin.unroute(rpc, disconnect)
            held = []

            def wait_for_server(route):
                held.append(route)

            admin.route(rpc, wait_for_server)
            submit.click()
            expect(submit).to_be_disabled()
            expect(sheet.get_by_text("Đang lưu…", exact=True)).to_be_visible()
            expect(sheet.get_by_role("button", name="Hủy", exact=True)).to_be_disabled()
            assert len(held) == 1
            # Reopening the queue must reflect the server's decision while the list reload is pending.
            list_reads = []

            def hold_report_list(route):
                if route.request.method == "GET":
                    list_reads.append(route)
                else:
                    route.continue_()

            listing = "**/api/reports"
            admin.route(listing, hold_report_list)
            with admin.expect_request(
                lambda r: r.method == "GET" and urlsplit(r.url).path == "/api/reports"
            ):
                with admin.expect_response(
                    lambda r: urlsplit(r.url).path == review_path
                ) as ack:
                    held[0].continue_()
            admin.unroute(rpc, wait_for_server)
            response = ack.value
            actual = response.request.post_data_json
            assert response.ok, (
                response.status,
                actual["expected_status"],
                response.json().get("message"),
            )
            assert sheet_heading == heading, (previous, sheet_heading, heading)
            assert (
                urlsplit(response.url).path == review_path
                and actual["expected_status"] == previous
                and actual["next_status"] == next_status
            )
            queue = admin.get_by_test_id("frame-292:4022")
            expect(queue).to_be_visible()
            row = queue.get_by_role("button", name=re.compile(re.escape(title)))
            if next_status == "reviewing":
                expect(row).to_contain_text("Đang xử lý")
            else:
                expect(row).to_have_count(0)
            for read in list_reads:
                read.continue_()
            admin.unroute(listing, hold_report_list)

        page = login(member, credentials)
        for locale, reason, resolved in [
            ("vi", "Ảnh không rõ", "đã xử lý"),
            ("en", "Unclear photo", "resolved"),
        ]:
            if locale == "en":
                page.goto(url + "/?frame=666-3592", wait_until="domcontentloaded")
                page.get_by_test_id("language-settings").click()
                page.get_by_test_id("language-en").click()
                page.get_by_role("button", name="Close", exact=True).click()
            page.goto(url + "/?frame=230-1379", wait_until="domcontentloaded")
            history = page.get_by_test_id("frame-230:1379")
            # Member history displays a text pill and arrow.
            cards = history.get_by_role("button", name=re.compile(re.escape(tag)))
            expect(cards).to_have_count(4)
            colors = set()
            for key, index, vi, en in [
                ("submitted", 3, "Chờ xét duyệt", "Pending review"),
                ("reviewing", 2, "Đang xử lý", "Under review"),
                ("resolved", 0, "Đã xử lý", "Resolved"),
                ("rejected", 1, "Đã từ chối", "Rejected"),
            ]:
                label = vi if locale == "vi" else en
                chip = history.get_by_role("button", name=label, exact=True)
                chip.click()
                expect(cards).to_have_count(1)
                expect(cards.get_by_text(label, exact=True)).to_be_visible()
                badge = cards.get_by_text(label, exact=True).locator('..')
                expect(cards.locator("img")).to_have_count(1)
                assert cards.locator("img").evaluate("async img => { await img.decode(); return img.naturalWidth > 0; }")
                colors.add(badge.evaluate("el => getComputedStyle(el).backgroundColor"))
                expect(history.get_by_text(titles[index], exact=True)).to_be_visible()
            assert len(colors) == 4
            history.get_by_test_id("253:465").click()
            expect(cards).to_have_count(4)
            page.goto(url + "/?frame=230-2075", wait_until="domcontentloaded")
            seen = page.get_by_role(
                "button", name=re.compile(r"(?:Status|Trạng thái): " + resolved, re.I)
            ).first
            expect(seen).to_be_visible()
            page.get_by_role("button", name=re.compile(re.escape(reason))).click()
            expect(
                page.get_by_test_id("frame-230:2052").get_by_text(re.compile(reason))
            ).to_be_visible()
            page.get_by_role(
                "button",
                name="Theo dõi báo cáo này" if locale == "vi" else "Track this report",
                exact=True,
            ).click()
            expect(
                page.get_by_test_id("frame-1249:216").get_by_role(
                    "button", name=re.compile(ids[titles[1]][:8], re.I)
                )
            ).to_be_visible()
            expect(
                page.get_by_test_id("frame-1249:216").get_by_text(re.compile(reason))
            ).to_be_visible()
        print(
            f"{width}pt · reviewer search, four localized filters, icon and color checks, and rejection reason passed in both languages.",
            flush=True,
        )
    finally:
        member.close()
        reviewer.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url", type=lambda s: s.rstrip("/"))
    parser.add_argument("--chromium")
    args = parser.parse_args()
    if urlsplit(args.url).hostname not in ("127.0.0.1", "localhost", "::1"):
        parser.error("Use the local QA server.")
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium)
        for width in (320, 414):
            check(browser, args.url, width)
        browser.close()
