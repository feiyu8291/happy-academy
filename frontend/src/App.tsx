import { useEffect, useState } from "react";
import {
  api,
  getSavedAccounts,
  getStoredToken,
  removeSavedAccount,
  saveAccount,
  setStoredToken,
  type SavedAccount,
} from "./api";
import type { BreadcrumbItem } from "./components/Breadcrumb";
import { CheckinModal } from "./components/CheckinModal";
import { StickerBookModal } from "./components/StickerBookModal";
import { AntiAddictionGuard, type GuardStatus } from "./components/AntiAddictionGuard";
import { LearningLayout } from "./components/LearningLayout";
import { SubjectSidebar, type ActiveSubject } from "./components/SubjectSidebar";
import { SpeechLoadingPill } from "./components/SpeechLoadingPill";
import { TopBar } from "./components/TopBar";
import { MobileBottomNav, type MobileTab } from "./components/mobile/MobileBottomNav";
import { MobileHomeLobby } from "./components/mobile/MobileHomeLobby";
import { MobileProfilePage } from "./components/mobile/MobileProfilePage";
import { AuthPage } from "./pages/AuthPage";
import { ChinesePlayground } from "./pages/ChinesePlayground";
import { CraftPlayground } from "./pages/CraftPlayground";
import { EnglishScenarios } from "./pages/EnglishScenarios";
import { LearningProgressPage } from "./pages/LearningProgressPage";
import { MathPlayground } from "./pages/MathPlayground";
import { ProfileSettings } from "./pages/ProfileSettings";
import { WrongBookPage } from "./pages/WrongBookPage";
import type { CheckinBadge, CurriculumMap, User } from "./types";

type OverlayScreen = "none" | "settings" | "progress" | "wrongbook" | "mobile_profile" | "checkin";

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [curriculum, setCurriculum] = useState<CurriculumMap>({});
  const [activeSubject, setActiveSubject] = useState<ActiveSubject>("math");
  const [mobileHome, setMobileHome] = useState(true);
  const [overlay, setOverlay] = useState<OverlayScreen>("none");
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>(() => getSavedAccounts());
  const [homeResetKey, setHomeResetKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showCheckin, setShowCheckin] = useState(false);
  const [showStickers, setShowStickers] = useState(false);
  const [checkinStatus, setCheckinStatus] = useState<{
    streak: number;
    today_completed: boolean;
    makeup_cards?: number;
    max_makeup_cards?: number;
    badges?: CheckinBadge[];
  }>({
    streak: 0,
    today_completed: false,
  });
  const [guardStatus, setGuardStatus] = useState<GuardStatus>({
    studySeconds: 0,
    isResting: false,
    restRemainingSec: 0,
  });

  useEffect(() => {
    const boot = async () => {
      try {
        const curr = await api.getCurriculum();
        setCurriculum(curr);
        const tok = getStoredToken();
        if (tok) {
          const me = await api.getMe();
          setUser(me);
          setSavedAccounts(saveAccount(tok, me));
          void api.getCheckinStatus().then((s) => setCheckinStatus(s)).catch(() => {});
        }
      } catch {
        setStoredToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    void boot();
  }, []);

  const handleLogout = () => {
    if (user) {
      setSavedAccounts(removeSavedAccount(user.id));
    }
    setStoredToken(null);
    setUser(null);
    setOverlay("none");
  };

  const handleAddAccount = () => {
    // Keep current account in savedAccounts so user can switch back with 1 click
    setStoredToken(null);
    setUser(null);
    setOverlay("none");
  };

  const handleSwitchAccount = async (acc: SavedAccount) => {
    try {
      setStoredToken(acc.token);
      const me = await api.getMe();
      setSavedAccounts(saveAccount(acc.token, me));
      setUser(me);
      setOverlay("none");
      setHomeResetKey((k) => k + 1);
      void api.getCheckinStatus().then((s) => setCheckinStatus(s)).catch(() => {});
    } catch {
      setSavedAccounts(removeSavedAccount(acc.id));
      setStoredToken(null);
      setUser(null);
    }
  };

  const handleStarsUpdated = (stars: number) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, stars };
      const tok = getStoredToken();
      if (tok) setSavedAccounts(saveAccount(tok, next));
      return next;
    });
  };

  const handleUserPatch = (patch: { stars: number; subject_levels: Record<string, string> }) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-amber-50 text-2xl font-bold text-amber-700">
        正在打开快乐学园...
      </div>
    );
  }

  if (!user) {
    return (
      <AuthPage
        curriculum={curriculum}
        onAuthenticated={(u) => {
          setUser(u);
          setSavedAccounts(getSavedAccounts());
          setActiveSubject("math");
          setOverlay("none");
          void api.getCheckinStatus().then((s) => setCheckinStatus(s)).catch(() => {});
        }}
      />
    );
  }

  const goHome = () => {
    setOverlay("none");
    setMobileHome(true);
    setHomeResetKey((k) => k + 1);
  };

  const breadcrumbItems: BreadcrumbItem[] = (() => {
    if (overlay === "progress") {
      return [{ label: "快乐学园", onClick: goHome }, { label: "学习记录与考级" }];
    }
    if (overlay === "wrongbook") {
      return [{ label: "快乐学园", onClick: goHome }, { label: "错题本" }];
    }
    if (overlay === "settings") {
      return [{ label: "快乐学园", onClick: goHome }, { label: "资料与设置" }];
    }
    if (overlay === "mobile_profile") {
      return [{ label: "快乐学园", onClick: goHome }, { label: "我的" }];
    }
    if (overlay === "checkin") {
      return [{ label: "快乐学园", onClick: goHome }, { label: "每日打卡" }];
    }
    const rootLabel =
      activeSubject === "math"
        ? "数学乐园"
        : activeSubject === "english"
          ? "English House"
          : activeSubject === "craft"
            ? "手工教程"
            : "语文启蒙";
    return [
      { label: "快乐学园", onClick: goHome },
      { label: rootLabel, onClick: goHome },
    ];
  })();
  const subjectSidebar = <SubjectSidebar activeSubject={activeSubject} onSelectSubject={setActiveSubject} />;

  const activeMobileTab: MobileTab =
    showCheckin || overlay === "checkin"
      ? "checkin"
      : overlay === "wrongbook"
        ? "wrongbook"
        : overlay === "mobile_profile" || overlay === "progress" || overlay === "settings"
          ? "profile"
          : "study";

  const handleSelectMobileTab = (tab: MobileTab) => {
    setShowCheckin(false);
    if (tab === "checkin") {
      setOverlay("checkin");
    } else if (tab === "study") {
      if (overlay === "none" && !mobileHome) {
        setMobileHome(true);
      }
      setOverlay("none");
    } else if (tab === "wrongbook") {
      setOverlay("wrongbook");
    } else if (tab === "profile") {
      setOverlay("mobile_profile");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50/70 via-sky-50/50 to-emerald-50/40 flex flex-col">
      <TopBar
        user={user}
        savedAccounts={savedAccounts}
        streak={checkinStatus.streak}
        todayCheckedIn={checkinStatus.today_completed}
        studySeconds={guardStatus.studySeconds}
        isResting={guardStatus.isResting}
        onGoHome={goHome}
        onOpenCheckin={() => setShowCheckin(true)}
        onOpenStickers={() => setShowStickers(true)}
        onOpenProgress={() => setOverlay((o) => (o === "progress" ? "none" : "progress"))}
        onOpenWrongBook={() => setOverlay((o) => (o === "wrongbook" ? "none" : "wrongbook"))}
        onOpenSettings={() => setOverlay((o) => (o === "settings" ? "none" : "settings"))}
        onSwitchAccount={(acc) => void handleSwitchAccount(acc)}
        onAddAccount={handleAddAccount}
        onLogout={handleLogout}
      />

      {showCheckin && (
        <CheckinModal
          onClose={() => setShowCheckin(false)}
          onStarsUpdated={handleStarsUpdated}
          onStatusChanged={(s) => setCheckinStatus(s)}
        />
      )}

      {showStickers && (
        <StickerBookModal
          userId={user.id}
          stars={user.stars}
          onClose={() => setShowStickers(false)}
        />
      )}

      <AntiAddictionGuard userId={user.id} onStatusChange={setGuardStatus} />

      {overlay !== "none" && overlay !== "checkin" && overlay !== "mobile_profile" && (
        <LearningLayout breadcrumbs={breadcrumbItems} />
      )}

      {overlay === "progress" ? (
        <div className="flex-1 pb-20 lg:pb-0">
          <LearningProgressPage
            user={user}
            onBack={() => setOverlay("none")}
            onUserUpdated={handleUserPatch}
          />
        </div>
      ) : overlay === "wrongbook" ? (
        <div className="flex-1 pb-20 lg:pb-0">
          <WrongBookPage
            user={user}
            onBack={() => setOverlay("none")}
            onUserUpdated={handleUserPatch}
          />
        </div>
      ) : overlay === "settings" ? (
        <div className="flex-1 pb-20 lg:pb-0">
          <ProfileSettings
            user={user}
            curriculum={curriculum}
            onBack={() => setOverlay("none")}
            onUserUpdated={(updated) => setUser(updated)}
          />
        </div>
      ) : overlay === "checkin" ? (
        <div className="flex-1">
          <CheckinModal
            asPage
            onClose={() => setOverlay("none")}
            onStarsUpdated={handleStarsUpdated}
            onStatusChanged={(s) => setCheckinStatus(s)}
          />
        </div>
      ) : overlay === "mobile_profile" ? (
        <div className="flex-1 pb-20 lg:pb-0">
          <MobileProfilePage
            user={user}
            savedAccounts={savedAccounts}
            streak={checkinStatus.streak}
            makeupCards={checkinStatus.makeup_cards ?? 0}
            maxMakeupCards={checkinStatus.max_makeup_cards ?? 3}
            badges={checkinStatus.badges}
            onOpenCheckin={() => setOverlay("checkin")}
            onOpenStickers={() => setShowStickers(true)}
            onOpenProgress={() => setOverlay("progress")}
            onOpenSettings={() => setOverlay("settings")}
            onSwitchAccount={(acc) => void handleSwitchAccount(acc)}
            onAddAccount={handleAddAccount}
            onLogout={handleLogout}
          />
        </div>
      ) : (
        <main className="mobile-app-main flex w-full flex-1 flex-col">
          {mobileHome && (
            <MobileHomeLobby
              user={user}
              onSelectSubject={(subj) => {
                setActiveSubject(subj);
                setMobileHome(false);
              }}
            />
          )}
          <div className={`${mobileHome ? "hidden lg:flex" : "flex"} w-full flex-1 flex-col`}>
            {activeSubject === "math" ? (
              <MathPlayground
                key={`math-${homeResetKey}`}
                user={user}
                onStarsUpdated={handleStarsUpdated}
                onUserUpdated={handleUserPatch}
                breadcrumbs={breadcrumbItems}
                subjectSidebar={subjectSidebar}
              />
            ) : activeSubject === "english" ? (
              <EnglishScenarios
                key={`eng-${homeResetKey}`}
                user={user}
                onStarsUpdated={handleStarsUpdated}
                onUserUpdated={handleUserPatch}
                breadcrumbs={breadcrumbItems}
                subjectSidebar={subjectSidebar}
              />
            ) : activeSubject === "craft" ? (
              <CraftPlayground
                key={`craft-${homeResetKey}`}
                breadcrumbs={breadcrumbItems}
                subjectSidebar={subjectSidebar}
              />
            ) : (
              <ChinesePlayground
                key={`cn-${homeResetKey}`}
                user={user}
                onStarsUpdated={handleStarsUpdated}
                onUserUpdated={handleUserPatch}
                breadcrumbs={breadcrumbItems}
                subjectSidebar={subjectSidebar}
              />
            )}
          </div>
        </main>
      )}

      <MobileBottomNav
        activeTab={activeMobileTab}
        todayCheckedIn={checkinStatus.today_completed}
        onSelectTab={handleSelectMobileTab}
      />
      <SpeechLoadingPill />
    </div>
  );
}

export default App;
