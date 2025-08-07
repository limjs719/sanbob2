
class MealService {
    constructor() {
        this.baseURL = 'https://open.neis.go.kr/hub/mealServiceDietInfo';
        this.schoolCode = {
            ATPT_OFCDC_SC_CODE: 'J10',
            SD_SCHUL_CODE: '7530079'
        };
        this.init();
    }

    init() {
        const dateInput = document.getElementById('meal-date');
        const searchBtn = document.getElementById('search-btn');
        
        // 오늘 날짜를 기본값으로 설정
        const today = new Date();
        const todayString = today.getFullYear() + '-' + 
            String(today.getMonth() + 1).padStart(2, '0') + '-' + 
            String(today.getDate()).padStart(2, '0');
        dateInput.value = todayString;

        // 이벤트 리스너 등록
        searchBtn.addEventListener('click', () => this.searchMeal());
        dateInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.searchMeal();
            }
        });

        // 페이지 로드 시 오늘 급식 정보 자동 조회
        this.searchMeal();
    }

    async searchMeal() {
        const dateInput = document.getElementById('meal-date');
        const selectedDate = dateInput.value;
        
        if (!selectedDate) {
            alert('날짜를 선택해주세요!');
            return;
        }

        this.showLoading();
        this.hideError();

        try {
            const mealData = await this.fetchMealData(selectedDate);
            this.displayMealInfo(mealData, selectedDate);
        } catch (error) {
            console.error('급식 정보 조회 실패:', error);
            this.showError();
        } finally {
            this.hideLoading();
        }
    }

    async fetchMealData(date) {
        // 날짜 형식을 YYYYMMDD로 변환
        const formattedDate = date.replace(/-/g, '');
        
        const url = `${this.baseURL}?` + new URLSearchParams({
            ...this.schoolCode,
            MLSV_YMD: formattedDate,
            Type: 'json'
        });

        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    }

    displayMealInfo(data, selectedDate) {
        const mealContainer = document.getElementById('meal-info');
        
        // API 응답 확인
        if (!data.mealServiceDietInfo || !data.mealServiceDietInfo[1] || !data.mealServiceDietInfo[1].row) {
            mealContainer.innerHTML = `
                <div class="meal-date">${this.formatDate(selectedDate)}</div>
                <div class="instruction">
                    <p>📝 해당 날짜에 급식 정보가 없습니다.</p>
                    <p>주말이나 공휴일인지 확인해주세요!</p>
                </div>
            `;
            return;
        }

        const meals = data.mealServiceDietInfo[1].row;
        let mealHTML = `<div class="meal-date">${this.formatDate(selectedDate)}</div>`;

        // 식사별로 그룹화
        const mealsByType = {};
        meals.forEach(meal => {
            const mealType = this.getMealTypeName(meal.MMEAL_SC_NM);
            if (!mealsByType[mealType]) {
                mealsByType[mealType] = [];
            }
            mealsByType[mealType].push(meal);
        });

        // 각 식사 유형별로 표시
        Object.keys(mealsByType).forEach(mealType => {
            mealHTML += `
                <div class="meal-type">
                    <h3>${mealType}</h3>
                    <div class="meal-menu">
            `;

            mealsByType[mealType].forEach(meal => {
                const menuItems = meal.DDISH_NM
                    .split('<br/>')
                    .filter(item => item.trim() !== '')
                    .map(item => this.cleanMenuItem(item));

                menuItems.forEach(item => {
                    mealHTML += `<span class="meal-menu-item">${item}</span>`;
                });
            });

            mealHTML += `
                    </div>
                </div>
            `;
        });

        mealContainer.innerHTML = mealHTML;
    }

    getMealTypeName(mealCode) {
        const mealTypes = {
            '조식': '🌅 아침',
            '중식': '🌞 점심',
            '석식': '🌙 저녁'
        };
        return mealTypes[mealCode] || mealCode;
    }

    cleanMenuItem(item) {
        // 알레르기 정보와 기타 특수 문자 제거
        return item
            .replace(/\([^)]*\)/g, '') // 괄호 안의 내용 제거
            .replace(/[0-9.]/g, '') // 숫자와 점 제거
            .replace(/\s+/g, ' ') // 여러 공백을 하나로
            .trim();
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        const dayOfWeek = ['일', '월', '화', '수', '목', '금', '토'][date.getDay()];
        
        return `${year}년 ${month}월 ${day}일 (${dayOfWeek})`;
    }

    showLoading() {
        document.getElementById('loading').style.display = 'block';
        document.getElementById('meal-container').style.display = 'none';
    }

    hideLoading() {
        document.getElementById('loading').style.display = 'none';
        document.getElementById('meal-container').style.display = 'block';
    }

    showError() {
        document.getElementById('error-message').style.display = 'block';
        document.getElementById('meal-container').style.display = 'none';
    }

    hideError() {
        document.getElementById('error-message').style.display = 'none';
    }
}

// 페이지 로드 완료 후 MealService 초기화
document.addEventListener('DOMContentLoaded', () => {
    new MealService();
});
