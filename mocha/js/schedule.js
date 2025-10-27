
    
// 가상의 일정 데이터 (실제로는 서버에서 가져와야 합니다)
const events = [
    { id: 1, date: '2025-10-08', title: '주간 회의', start: '10:00', end: '11:00', memo: '주요 안건 논의' },
    { id: 2, date: '2025-10-08', title: '클라이언트 미팅', start: '14:00', end: '15:30', memo: '프로젝트 A 관련' },
    { id: 3, date: '2025-10-15', title: '팀 워크샵', start: '09:00', end: '18:00', memo: '강원도 출장' },
    { id: 4, date: '2025-10-20', title: '분기별 보고서 제출 마감', start: '', end: '', memo: '' },
    { id: 5, date: '2025-09-29', title: '9월 최종 마감', start: '', end: '', memo: '' },
];

// 현재 달력의 연도와 월을 저장할 전역 변수
let currentYear;
let currentMonth; // 0부터 시작 (0=1월, 11=12월)
let selectedDateElement = null; // 현재 선택된 날짜의 <td> 요소를 저장

// DOM 요소
const calTitle = document.getElementById('cal-title');
const calBody = document.getElementById('cal-body');
const eventListTitle = document.getElementById('event-list-title');
const eventList = document.getElementById('event-list');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const btnToday = document.getElementById('btn-today');
const btnNew = document.getElementById('btn-new');
const eventModal = new bootstrap.Modal(document.getElementById('eventModal'));
const eventForm = document.getElementById('event-form');
const eventDateInput = document.getElementById('event-date');
const eventTitleInput = document.getElementById('event-title');
const eventStartInput = document.getElementById('event-start');
const eventEndInput = document.getElementById('event-end');
const eventMemoInput = document.getElementById('event-memo');
const eventIdInput = document.getElementById('event-id');
const btnDelete = document.getElementById('btn-delete');

/**
 * 날짜 객체에서 'YYYY-MM-DD' 형식의 문자열을 반환합니다.
 * @param {Date} date - 날짜 객체
 * @returns {string} 'YYYY-MM-DD' 형식의 문자열
 */
function formatDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

/**
 * 달력의 헤더 제목을 업데이트합니다.
 */
function updateCalTitle() {
    calTitle.textContent = `${currentYear}. ${String(currentMonth + 1).padStart(2, '0')}`;
}

/**
 * 달력에 날짜를 그립니다.
 */
function renderCalendar() {
    const today = new Date();
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
    const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);
    const firstDayWeek = firstDayOfMonth.getDay(); // 0=일요일, 6=토요일
    const lastDate = lastDayOfMonth.getDate();

    calBody.innerHTML = ''; // 기존 내용 초기화
    
    // 이전에 선택된 날짜가 현재 달에 포함되지 않으면 선택 초기화 (월 이동 시)
    const prevSelectedDateString = selectedDateElement ? selectedDateElement.getAttribute('data-date') : null;
    let targetDateString = prevSelectedDateString;
    
    // 이전에 선택된 날짜가 없거나 현재 월에 속하지 않으면 오늘 날짜 또는 월의 첫날을 기본 선택으로 설정
    if (!targetDateString || targetDateString.substring(0, 7) !== `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`) {
        if (currentYear === today.getFullYear() && currentMonth === today.getMonth()) {
            targetDateString = formatDateString(today);
        } else {
             // 현재 월의 첫 번째 유효한 날짜를 기본 선택 날짜로 설정
            targetDateString = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-01`;
        }
    }
    selectedDateElement = null;


    let date = 1;
    let currentRow;

    // 달력 날짜 채우기
    for (let i = 0; i < 6; i++) {
        currentRow = document.createElement('tr');
        for (let j = 0; j < 7; j++) {
            const cell = document.createElement('td');
            cell.classList.add('p-2', 'align-top', 'calendar-day'); // p-3 -> p-2로 변경하여 여백 감소
            cell.style.height = '120px'; // 높이 설정
            
            // 지난달/다음달 빈칸 처리
            if (i === 0 && j < firstDayWeek) {
                cell.classList.add('bg-light'); // 비어있는 칸 배경색
            } else if (date > lastDate) {
                cell.classList.add('bg-light'); // 비어있는 칸 배경색
            } else {
                const day = date;
                const cellDate = new Date(currentYear, currentMonth, day);
                const dateString = formatDateString(cellDate);

                // 날짜 숫자 표시부 생성
                const dateNumberDiv = document.createElement('div');
                dateNumberDiv.classList.add('d-flex', 'justify-content-between', 'align-items-center', 'mb-1');
                
                const dayStrong = document.createElement('strong');
                dayStrong.textContent = day;
                
                // 요일 색상 설정
                if (j === 0) dayStrong.classList.add('text-danger');
                else if (j === 6) dayStrong.classList.add('text-primary');
                else dayStrong.classList.add('text-dark');
                
                // 오늘 날짜 표시 로직
                if (currentYear === today.getFullYear() && currentMonth === today.getMonth() && day === today.getDate()) {
                    // today.classList.add('bg-warning', 'text-white', 'rounded-circle', 'd-inline-block', 'p-1'); // 이 방식 대신
                    dayStrong.style.cssText = 'padding: 2px 7px; background-color: #ffc107; color: white !important; border-radius: 50%; display: inline-block;';
                }

                dateNumberDiv.appendChild(dayStrong);
                cell.appendChild(dateNumberDiv);

                // 일정 마커 컨테이너 생성 (스크롤 가능하도록 CSS 추가)
                const eventMarkerContainer = document.createElement('div');
                eventMarkerContainer.classList.add('small', 'event-markers');
                // CSS 보완: 셀 높이를 초과할 경우 스크롤 허용 및 공간 확보
                eventMarkerContainer.style.cssText = 'max-height: 80px; overflow-y: auto; overflow-x: hidden;';
                
                // 일정 마커 추가 로직
                const dayEvents = events.filter(e => e.date === dateString);
                
                dayEvents.forEach(event => {
                    const eventEl = document.createElement('div');
                    eventEl.classList.add('text-truncate', 'badge', 'bg-info', 'text-white', 'd-block', 'event-item');
                    // 마커 스타일 보완: 여백과 패딩을 줄여 여러 개가 표시되도록 함
                    eventEl.style.cssText = 'cursor: pointer; margin-bottom: 2px !important; padding: 1px 4px !important;';
                    eventEl.textContent = event.title;
                    eventEl.setAttribute('data-event-id', event.id);
                    eventMarkerContainer.appendChild(eventEl);
                });
                
                cell.appendChild(eventMarkerContainer);
                cell.setAttribute('data-date', dateString);
                
                // 클릭 이벤트 리스너 추가
                cell.addEventListener('click', () => selectDate(cell));
                
                // 선택된 날짜와 일치하면 선택 상태로 표시 준비
                if (dateString === targetDateString) {
                    selectedDateElement = cell;
                }
                
                date++;
            }
            currentRow.appendChild(cell);
        }
        // 날짜가 채워지지 않은 행은 건너뛰기
        if (date > lastDate && firstDayWeek === 0 && i > 4) break; // 6번째 행이 필요 없으면 중단 (CSS 조정 필요 없을 경우)
        if (date > lastDate && i !== 0) break; // 첫 행이 비어있지 않다면
        
        calBody.appendChild(currentRow);
    }
    
    // 렌더링 후, 선택된 날짜를 강조하고 이벤트 목록을 표시
    if (selectedDateElement) {
        selectDate(selectedDateElement);
    } else {
        // 선택된 날짜가 없으면 (이전 달/다음 달 이동 등으로 인해) 기본 선택
        const firstDateCell = calBody.querySelector('td[data-date]');
        if (firstDateCell) {
             selectDate(firstDateCell);
        }
    }
    
    // 일정 항목 클릭 이벤트 리스너 (일정 수정 모달) - 캘린더 내 마커
    document.querySelectorAll('.event-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.stopPropagation(); // 셀 클릭 이벤트 전파 방지
            const eventId = parseInt(item.getAttribute('data-event-id'));
            const event = events.find(e => e.id === eventId);
            openEventModal(event);
        });
    });
}

/**
 * 특정 날짜를 선택하고 해당 날짜의 이벤트를 표시합니다.
 * @param {HTMLTableCellElement} cell - 클릭된 <td> 요소
 */
function selectDate(cell) {
    if (selectedDateElement) {
        selectedDateElement.classList.remove('table-primary');
    }
    
    selectedDateElement = cell;
    cell.classList.add('table-primary');
    
    const selectedDate = cell.getAttribute('data-date');
    const [year, month, day] = selectedDate.split('-');
    
    eventListTitle.textContent = `${year}년 ${parseInt(month)}월 ${parseInt(day)}일 일정`;
    
    const dayEvents = events.filter(e => e.date === selectedDate).sort((a, b) => {
        // 시간이 있는 경우 시간으로 정렬, 없는 경우 등록 순
        const timeA = a.start || '99:99'; 
        const timeB = b.start || '99:99';
        return timeA.localeCompare(timeB);
    });
    
    eventList.innerHTML = '';
    
    if (dayEvents.length === 0) {
        eventList.innerHTML = '<div class="text-muted small">등록된 일정이 없습니다.</div>';
    } else {
        dayEvents.forEach(event => {
            const timeRange = (event.start && event.end) ? `${event.start} ~ ${event.end}` : '종일';
            const eventItem = document.createElement('a');
            eventItem.href = '#';
            eventItem.classList.add('d-block', 'text-decoration-none', 'text-dark', 'p-2', 'mb-2', 'border', 'rounded', 'shadow-sm', 'event-detail-item');
            eventItem.innerHTML = `
                <strong>${event.title}</strong>
                <span class="badge bg-secondary ms-2">${timeRange}</span>
                <p class="mb-0 small text-muted">${event.memo || '메모 없음'}</p>
            `;
            eventItem.setAttribute('data-event-id', event.id);
            
            // 상세 목록 클릭 시 수정 모달 열기
            eventItem.addEventListener('click', (e) => {
                e.preventDefault();
                openEventModal(event);
            });
            
            eventList.appendChild(eventItem);
        });
    }
}

/**
 * 일정 등록/수정 모달을 엽니다.
 * @param {object} event - 수정할 이벤트 객체. 없으면 등록 모드.
 */
function openEventModal(event = null) {
    eventForm.reset();
    btnDelete.classList.add('d-none');
    
    if (event) {
        // 수정 모드
        document.querySelector('#eventModal .modal-title').textContent = '일정 수정';
        eventDateInput.value = event.date;
        eventTitleInput.value = event.title;
        eventStartInput.value = event.start;
        eventEndInput.value = event.end;
        eventMemoInput.value = event.memo;
        eventIdInput.value = event.id;
        btnDelete.classList.remove('d-none');
    } else {
        // 등록 모드 (새 일정)
        document.querySelector('#eventModal .modal-title').textContent = '새 일정 등록';
        eventIdInput.value = '';
        
        // 현재 선택된 날짜로 기본 설정
        if (selectedDateElement) {
            eventDateInput.value = selectedDateElement.getAttribute('data-date');
        } else {
            // 선택된 날짜가 없으면 오늘 날짜로 기본 설정
            eventDateInput.value = formatDateString(new Date());
        }
    }
    
    eventModal.show();
}

/**
 * 달력 초기화 및 이동 기능을 설정합니다.
 */
function initCalendar() {
    const today = new Date();
    
    // ----------------------------------------------------
    // '오늘 날짜' 기준으로 초기화 (원래의 기능)
    currentYear = today.getFullYear();
    currentMonth = today.getMonth();
    
    /*
    // ----------------------------------------------------
    // '특정 날짜' (2025년 9월) 기준으로 초기화 (테스트용)
    currentYear = 2025;
    currentMonth = 8; // 8은 9월을 의미합니다 (0부터 시작)
    */
    
    updateCalTitle();
    renderCalendar();

    // 이전 달 버튼
    btnPrev.addEventListener('click', () => {
        currentMonth--;
        if (currentMonth < 0) {
            currentMonth = 11;
            currentYear--;
        }
        updateCalTitle();
        renderCalendar();
    });

    // 다음 달 버튼
    btnNext.addEventListener('click', () => {
        currentMonth++;
        if (currentMonth > 11) {
            currentMonth = 0;
            currentYear++;
        }
        updateCalTitle();
        renderCalendar();
    });

    // 오늘 버튼
    btnToday.addEventListener('click', () => {
        currentYear = today.getFullYear();
        currentMonth = today.getMonth();
        
        // 오늘 날짜로 선택 요소 강제 초기화 후 렌더링
        selectedDateElement = null; 
        
        updateCalTitle();
        renderCalendar();
    });
    
    // '새 일정' 버튼
    btnNew.addEventListener('click', () => {
        // 현재 선택된 날짜를 scheduleWrite.html로 전달하여 기본값 설정 가능
        const selectedDate = selectedDateElement ? selectedDateElement.getAttribute('data-date') : formatDateString(new Date());
        window.location.href = `../schedule/scheduleWrite.html?date=${selectedDate}`;
        // openEventModal(); // 모달로 처리할 경우
    });
    
    // 폼 제출 (일정 저장) - 가상의 저장 로직
    eventForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const date = eventDateInput.value;
        const title = eventTitleInput.value;
        const start = eventStartInput.value;
        const end = eventEndInput.value;
        const memo = eventMemoInput.value;
        const id = eventIdInput.value ? parseInt(eventIdInput.value) : null;
        
        if (title.trim() === '') {
            alert('일정 제목을 입력해주세요.');
            return;
        }

        if (id) {
            // 수정
            const index = events.findIndex(e => e.id === id);
            if (index !== -1) {
                // 원본 데이터를 수정하고 날짜 변경 시 해당 월로 이동하도록 처리
                events[index] = { id, date, title, start, end, memo };
                
                // 현재 달력과 수정된 일정의 달이 다르면 해당 달로 이동
                const [newYear, newMonth] = date.split('-').map(Number);
                if (currentYear !== newYear || currentMonth !== newMonth - 1) {
                    currentYear = newYear;
                    currentMonth = newMonth - 1;
                }
            }
            alert('일정이 수정되었습니다.');
        } else {
            // 등록
            const newId = events.length > 0 ? Math.max(...events.map(e => e.id)) + 1 : 1;
            events.push({ id: newId, date, title, start, end, memo });
            
            // 등록된 일정의 달로 이동
            const [newYear, newMonth] = date.split('-').map(Number);
            currentYear = newYear;
            currentMonth = newMonth - 1;
            
            alert('일정이 등록되었습니다.');
        }
        
        eventModal.hide();
        renderCalendar(); // 달력 다시 그리기
    });
    
    // 삭제 버튼 - 가상의 삭제 로직
    btnDelete.addEventListener('click', () => {
        const id = parseInt(eventIdInput.value);
        if (confirm('정말로 이 일정을 삭제하시겠습니까?')) {
            const index = events.findIndex(e => e.id === id);
            if (index !== -1) {
                events.splice(index, 1);
            }
            eventModal.hide();
            renderCalendar(); // 달력 다시 그리기
            alert('일정이 삭제되었습니다.');
        }
    });
}

// 페이지 로드 시 달력 초기화
document.addEventListener('DOMContentLoaded', initCalendar);

