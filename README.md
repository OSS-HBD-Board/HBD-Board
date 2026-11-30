# 온라인 생일 축하게시판 (HBD-Board)

기존 오픈소스 방명록(`online-guestbook`)을 기반으로, 생일자를 위한 삼행시 작성과 축하 메시지를 함께 나눌 수 있도록 개선한 웹 애플리케이션이다.

- **팀명:** 꿀호떡
- **팀원:** 고은지(22500029), 윤세나(22500454)

## 배포 링크
- **Vercel Deployment:** https://hbd-board-hths-n04tkxswo-aibartender.vercel.app/

## 원본 오픈소스 출처 및 라이선스
- **Original Repository:** [yunkhngn/online-guestbook](https://github.com/yunkhngn/online-guestbook)
- 본 프로젝트는 원본 오픈소스의 라이선스 및 출처 표기를 준수함.

## 주요 변경 사항 (13주차 MVP 기본 구현)
- **F1 (기존 핵심 기능 유지):** 생일 축하 편지 작성 및 작성된 편지 조회 기능 유지
- **F3 (신규 기능 기본 구현):** 메인 화면(`HeadCard.js`)의 기존 배경 이미지 영역을 제거하고, 생일 주인공 이름 기반 **3줄 삼행시 실시간 입력 기능** 구현

## 실행 방법
```bash
# 1. 패키지 설치gi
npm install
# 2. 개발 서버 실행
npm run dev
# 3. 프로덕션 빌드
npm run build