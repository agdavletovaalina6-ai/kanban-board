document.addEventListener('DOMContentLoaded', function() {
    //модальное окно
    const dialog = document.getElementById('modal');
    const createTaskBtn = document.getElementById('create-task');
    const saveTaskBtn = document.getElementById('save-task');
    const cancelTaskBtn = document.getElementById('cancel-task');
    const selectWrap = document.getElementById('tagSelect');
    const dropdown = document.getElementById('tagDropdown');
    const selectedText = document.getElementById('selectedText');
    const tagSelector = document.getElementById('tagSelector');
    const tagInput = document.getElementById('task-tag');

    const defaultOption = selectWrap.querySelector('.default_option');
    const options = dropdown.querySelectorAll('li');
    const tagOptions = tagSelector.querySelectorAll('.tag-option');

    //выбор цвета
    const colorSelector = document.getElementById('colorSelector');
    const colorOptions = colorSelector.querySelectorAll('.color-option');

    let tasks = [];
    let currentFilter = 'все теги';
    let selectedTag = '';
    let selectedColor = '#667eea';
    let isEditing = false;

    if (createTaskBtn) {
        createTaskBtn.addEventListener('click', function() {
            dialog.showModal();
        });
    }

    if (cancelTaskBtn) {
        cancelTaskBtn.addEventListener('click', function() {
            dialog.close();
            resetModal();
        });
    }

    if (dialog) {
        dialog.addEventListener('click', function(event) {
            if (event.target === dialog) {
                dialog.close();
                resetModal();
            }
        });
    }

    function renderCalendar() {
        const months = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 
                    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
        const currentDate = new Date();
        const currentYear = currentDate.getFullYear();
        const currentMonth = currentDate.getMonth();
        const currentDay = currentDate.getDate();

        document.querySelector('.calendar_month').innerText = months[currentMonth];
        document.querySelector('.calendar_year').innerText = currentYear;

    //очищаем контейнер
        const container = document.getElementById('calendarDays');
        container.innerHTML = '';

    //первый день месяца (0 - воскресенье, 1 - понедельник)
        const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
    //количество дней в месяце
        const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

    //смещение для понедельника (если первый день воскресенье, смещение = 6)
        const offset = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;

    //создаём строки
        let week = document.createElement('div');
        week.classList.add('calendar_day-numbers-row');

    //добавляем пустые ячейки
        for (let i = 0; i < offset; i++) {
            const empty = document.createElement('span');
            empty.classList.add('calendar_day-number-empty');
            week.appendChild(empty);
        }

    //добавляем дни месяца
        for (let day = 1; day <= daysInMonth; day++) {
            const dayElement = document.createElement('span');
            dayElement.classList.add('calendar_day-number');
            dayElement.innerText = day;

            if (day === currentDay) {
                dayElement.classList.add('calendar_day-number-current');
            }
            week.appendChild(dayElement);

        //если это последний день недели (суббота) или последний день месяца
            if ((day + offset) % 7 === 0 || day === daysInMonth) {
                container.appendChild(week);
            //создаём новую строку, если это не последний день
                if (day !== daysInMonth) {
                    week = document.createElement('div');
                    week.classList.add('calendar_day-numbers-row');
                }
            }
        }
    }
    renderCalendar();
    //открытие/закрытие
    defaultOption.addEventListener('click', function(e) {
        e.stopPropagation();
        selectWrap.classList.toggle('active');
    });
    //выбор опции
    options.forEach(option => {
        option.addEventListener('click', function() {
            const value = this.dataset.value;
            const text = this.textContent.trim();
            
            //обновляем выбранный текст
            selectedText.textContent = text;
            
            //убираем активный класс у всех опций
            options.forEach(opt => opt.classList.remove('active'));
            
            //добавляем активный класс выбранной опции
            this.classList.add('active');
            
            //закрываем список
            selectWrap.classList.remove('active');
            currentFilter = value;
            renderTasks();
            updateCounters();
        });
    });
    //закрытие при клике вне списка
    document.addEventListener('click', function(e) {
        if (!selectWrap.contains(e.target)) {
            selectWrap.classList.remove('active');
        }
    });

    // работа с задачами  
    //загрузка
    function loadTasks() {
        const saved = localStorage.getItem('tasks');
        if (saved) {
            tasks = JSON.parse(saved);
        }
        renderTasks();
        updateCounters();
        initializeDragAndDrop();
    }
    //сохранение
    function saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(tasks));
    }
    //проверка на цвет
    function isDarkColor(hexColor) {
        hexColor = hexColor.replace('#', '');
        if (hexColor.length === 3) {
            hexColor = hexColor[0] + hexColor[0] + 
                       hexColor[1] + hexColor[1] + 
                       hexColor[2] + hexColor[2];
        }
        const r = parseInt(hexColor.substring(0, 2), 16);
        const g = parseInt(hexColor.substring(2, 4), 16);
        const b = parseInt(hexColor.substring(4, 6), 16);
        const brightness = (r * 299 + g * 587 + b * 114) / 1000;
        return brightness < 128;
    }
    //тег
    function formatTag(tag) {
        if (!tag || tag === 'Без тега') return 'Без тега';
        return tag.charAt(0).toUpperCase() + tag.slice(1);
    }
    
    //создание задачи
    function createTaskCard(task) {
        const card = document.createElement('div');
        card.className = 'task-card';
        card.dataset.id = task.id;
        card.style.backgroundColor = task.color || '#4CAF50';
        
        const isDark = isDarkColor(task.color || '#4CAF50');
        card.style.color = isDark ? 'white' : '#333';

        card.innerHTML = `
            <div class="task-title">${task.title}</div>
            <div class="task-desc">${task.description || ''}</div>
            <span class="task-tag">${formatTag(task.tag)}</span>
            <button class="delete-btn" data-id="${task.id}">✕</button>
        `;

        card.addEventListener('click', function(e) {
            if (e.target.classList.contains('delete-btn')) return;
            openEditModal(task);
        })

        card.querySelector('.delete-btn').addEventListener('click', function(e) {
            e.stopPropagation();
            if (confirm('Удалить задачу?')) {
                card.classList.add('removing');
                setTimeout(() => {
                    tasks = tasks.filter(t => t.id !== task.id);
                    renderTasks();
                    saveTasks();
                    updateCounters();
                    initializeDragAndDrop();
                }, 300);
                
            }
        });

        return card;
    }
    //редактирование задачи
    function openEditModal(task) {
        isEditing = true;
        document.getElementById('modalTitle').textContent = 'Редактирование задачи';
        document.getElementById('save-task').textContent = 'Сохранить';
        //заменяем поля
        document.getElementById('edit-id').value = task.id;
        document.getElementById('task-title').value = task.title;
        document.getElementById('task-desc').value = task.description || '';
        //тег
        const tagInput = document.getElementById('task-tag');
        const tagOptions = document.querySelectorAll('.tag-option');
        const tagSelector = document.getElementById('tagSelector');
        //ищем совпадение среди предложенных тегов
        let found = false;
        tagOptions.forEach(opt => {
            opt.classList.remove('active');
            if (opt.dataset.tag === task.tag) {
                opt.classList.add('active');
                found = true;
                tagInput.style.display = 'none';
                selectedTag = task.tag;
            }
        });
        //если тег не найден среди предложенных
        if (!found && task.tag && task.tag !== 'Без тега') {
            tagInput.style.display = 'block';
            tagInput.value = task.tag;
            selectedTag = '';
        } else if (!found) {
            tagInput.style.display = 'none';
            tagInput.value = '';
            selectedTag = '';
        }
        //цвет
        let colorFound = false;
        colorOptions.forEach(opt => {
            opt.classList.remove('active');
            if (opt.dataset.color === task.color) {
                opt.classList.add('active');
                colorFound = true;
                selectedColor = task.color;
            }
        });
        if (!colorFound) {
            colorOptions[0].classList.add('active');
            selectedColor = task.color || '#667eea';
        }
        dialog.showModal();
    }

    function resetModal() {
        document.getElementById('edit-id').value = '';
        document.getElementById('modalTitle').textContent = 'Создание новой задачи';
        document.getElementById('save-task').textContent = 'Создать';
        document.getElementById('task-title').value = '';
        document.getElementById('task-desc').value = '';
        document.getElementById('task-tag').value = '';
        document.getElementById('task-tag').style.display = 'none';
        isEditing = false;
        selectedTag = '';
        selectedColor = '#667eea';
        tagOptions.forEach(opt => opt.classList.remove('active'));
        colorOptions.forEach(opt => opt.classList.remove('active'));
        colorOptions[0].classList.add('active');
    }
    
    tagOptions.forEach(option =>{
        option.addEventListener('click', function(){
            tagOptions.forEach(opt => opt.classList.remove('active'));
            this.classList.add('active');
        
            const tag = this.dataset.tag;
        
            if (tag === 'custom') {
                tagInput.style.display = 'block';
                tagInput.value = '';
                tagInput.focus();
                selectedTag = '';
            } else {
                tagInput.style.display = 'none';
                selectedTag = tag;
            }
        });
    });
    tagInput.addEventListener('input', function() {
        selectedTag = this.value.trim() || '';
    });

    //по умолчанию выбираем первый цвет
    colorOptions[0].classList.add('active');
    colorOptions.forEach(option => {
        option.addEventListener('click', function() {
            colorOptions.forEach(opt => opt.classList.remove('active'));
            this.classList.add('active');
            selectedColor = this.dataset.color;
        });
    });
    //создание по enter
    const titleInput = document.getElementById('task-title');
    const descInput = document.getElementById('task-desc');

    titleInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            saveTaskBtn.click();
        }
    });

    descInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && e.ctrlKey) {
            e.preventDefault();
            saveTaskBtn.click();
        }
    });

    if (saveTaskBtn) {
        saveTaskBtn.addEventListener('click', function() {
            const titleInput = document.getElementById('task-title');
            const descInput = document.getElementById('task-desc');
            const tagInput = document.getElementById('task-tag');
            const editId = document.getElementById('edit-id').value;

            if (!titleInput.value.trim()) {
                alert('Введите заголовок задачи!');
                titleInput.focus();
                return;
            }
             //если выбран кастомный тег, берём из поля
            let finalTag = selectedTag;
            if (tagInput.style.display !== 'none' && tagInput.value.trim()) {
                finalTag = tagInput.value.trim().toLowerCase();
            }
            if (editId) {
                const taskIndex = tasks.findIndex(t => t.id === editId);
                if (taskIndex !== -1) {
                    tasks[taskIndex] = {
                        ...tasks[taskIndex],
                        title: titleInput.value.trim(),
                        description: descInput.value.trim() || '',
                        tag: finalTag || 'Без тега',
                        color: selectedColor || '#667eea'
                    };
                }
            } else{
                const newTask = {
                    id: Date.now().toString(),
                    title: titleInput.value.trim(),
                    description: descInput.value.trim() || '',
                    tag: finalTag || 'Без тега',
                    color: selectedColor || '#667eea',
                    status: 'todo'
                };
                tasks.push(newTask);
            }
            renderTasks();
            saveTasks();
            updateCounters();
            initializeDragAndDrop();

            dialog.close();
            document.getElementById('edit-id').value = '';
            document.getElementById('modalTitle').textContent = 'Создание новой задачи';
            document.getElementById('save-task').textContent = 'Создать';
            isEditing = false;

            titleInput.value = '';
            descInput.value = '';
            tagInput.value = '';
            tagInput.style.display = 'none';
            selectedColor = '#667eea';
            selectedTag = '';
            colorOptions.forEach(opt => opt.classList.remove('active'));
            colorOptions[0].classList.add('active');
            tagOptions.forEach(opt => opt.classList.remove('active'));
        });
    }

    //фильтр по тегу
    function getFilteredTasks() {
        if (currentFilter === 'все теги') {
            return tasks;
        }
        return tasks.filter(task => {
            const taskTag = task.tag ? task.tag.toLowerCase() : '';
            return taskTag === currentFilter.toLowerCase();
        });
    }
    //отображение задач
    function renderTasks() {
        const todoList = document.getElementById('todo-list');
        const progressList = document.getElementById('progress-list');
        const doneList = document.getElementById('done-list');

        if (!todoList || !progressList || !doneList) {
            console.error('Элементы списков не найдены!');
            return;
        }

        todoList.innerHTML = '';
        progressList.innerHTML = '';
        doneList.innerHTML = '';

        const filteredTasks = getFilteredTasks();

        if (tasks.length === 0) {
            const emptyMessage = document.createElement('div');
            emptyMessage.className = 'empty-message';
            emptyMessage.textContent = 'Создайте первую задачу!';
            todoList.appendChild(emptyMessage);
            return;
        }

        if (filteredTasks.length === 0) {
            const emptyMessage = document.createElement('div');
            emptyMessage.className = 'empty-message';
            emptyMessage.textContent = 'Задачи отсутствуют';
            todoList.appendChild(emptyMessage.cloneNode(true));
            progressList.appendChild(emptyMessage.cloneNode(true));
            doneList.appendChild(emptyMessage.cloneNode(true));
            return;
        }

        filteredTasks.forEach(task => {
            const card = createTaskCard(task);

            if (task.status === 'todo') {
                todoList.appendChild(card);
            } else if (task.status === 'progress') {
                progressList.appendChild(card);
            } else if (task.status === 'done') {
                doneList.appendChild(card);
            }
        });
    }
    //перетаскивание
    function initializeDragAndDrop() {
        const todoList = document.getElementById('todo-list');
        const progressList = document.getElementById('progress-list');
        const doneList = document.getElementById('done-list');

        if (!todoList || !progressList || !doneList) {
            console.error('Одного из элементов не существует!');
            return;
        }

        if (todoList.sortable) todoList.sortable.destroy();
        if (progressList.sortable) progressList.sortable.destroy();
        if (doneList.sortable) doneList.sortable.destroy();

        new Sortable(todoList, {
            group: 'tasks',
            animation: 300,
            onEnd: function(evt) {
                const taskId = evt.item.dataset.id;
                const newStatus = evt.to.parentElement.className.split(' ')[1];
                const task = tasks.find(t => t.id === taskId);
                if (!task) return;
                const oldStatus = evt.from.parentElement.className.split(' ')[1];
                if (oldStatus !== newStatus) {
                    task.status = newStatus;
                }
                saveTasks();
                updateCounters();
            }
        });

        new Sortable(progressList, {
            group: 'tasks',
            animation: 300,
            onEnd: function(evt) {
                const taskId = evt.item.dataset.id;
                const newStatus = evt.to.parentElement.className.split(' ')[1];
                const task = tasks.find(t => t.id === taskId);
                if (!task) return;
                const oldStatus = evt.from.parentElement.className.split(' ')[1];
                if (oldStatus !== newStatus) {
                    task.status = newStatus;
                }
                saveTasks();
                updateCounters();
            }
        });

        new Sortable(doneList, {
            group: 'tasks',
            animation: 300,
            onEnd: function(evt) {
                const taskId = evt.item.dataset.id;
                const newStatus = evt.to.parentElement.className.split(' ')[1];
                const task = tasks.find(t => t.id === taskId);
                if (!task) return;
                const oldStatus = evt.from.parentElement.className.split(' ')[1];
                if (oldStatus !== newStatus) {
                    task.status = newStatus;
                }
                saveTasks();
                updateCounters();
            }
        });
    }
    //счётчики
    function updateCounters() {
        const filteredTasks = getFilteredTasks();
        const todoCount = filteredTasks.filter(t => t.status === 'todo').length;
        const progressCount = filteredTasks.filter(t => t.status === 'progress').length;
        const doneCount = filteredTasks.filter(t => t.status === 'done').length;

        document.querySelector('.todo .count').textContent = todoCount;
        document.querySelector('.progress .count').textContent = progressCount;
        document.querySelector('.done .count').textContent = doneCount;
    }
    //загрузка
    loadTasks();
    //частиты на фоне
    function createParticles() {
        const colors = [
            'rgba(255, 178, 146, 0.3)',
            'rgba(216, 181, 255, 0.3)',
            'rgba(173, 146, 255, 0.3)',
            'rgba(255, 255, 255, 0.2)'
        ];
    
        for (let i = 0; i < 30; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
        
            const size = Math.random() * 20 + 5;
            particle.style.width = size + 'px';
            particle.style.height = size + 'px';
            particle.style.background = colors[Math.floor(Math.random() * colors.length)];
            particle.style.left = Math.random() * 100 + '%';
            particle.style.animationDelay = Math.random() * 20 + 's';
            particle.style.animationDuration = (Math.random() * 15 + 15) + 's';
        
            document.body.appendChild(particle);
        }
    }
    // Запуск
    createParticles();
});