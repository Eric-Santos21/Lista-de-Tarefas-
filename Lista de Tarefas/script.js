const taskInput = document.getElementById('taskInput');
const addTaskBtn = document.getElementById('addTaskBtn');
const taskList = document.getElementById('taskList');
const feedbackMessage = document.getElementById('feedbackMessage');
const pngFileInput = document.getElementById('pngFileInput');

let currentTaskWaitingForPngId = null;
let dragItem = null; 

function showFeedback(message, type) {
    feedbackMessage.textContent = message;
    feedbackMessage.className = type;
    feedbackMessage.classList.remove('hidden');

    setTimeout(() => {
        feedbackMessage.classList.add('hidden');
    }, 3000);
}

function getTasks() {
    return JSON.parse(localStorage.getItem('tasks')) || [];
}

function saveTasks(tasks) {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

function dragStart(e) {
    dragItem = this; 
    e.dataTransfer.effectAllowed = 'move';
    setTimeout(() => this.classList.add('dragging'), 0); 
}

function dragEnd() {
    this.classList.remove('dragging');
    dragItem = null;
}

function dragOver(e) {
    e.preventDefault();
}

function dragEnter(e) {
    e.preventDefault();
    this.style.borderTop = '2px solid var(--main-color)'; 
}

function dragLeave() {
    this.style.borderTop = '';
}

function drop(e) {
    e.preventDefault();
    this.style.borderTop = '';

    if (dragItem !== this) {
        const draggedId = Number(dragItem.getAttribute('data-id'));
        const targetId = Number(this.getAttribute('data-id'));

        let tasks = getTasks();
        const draggedIndex = tasks.findIndex(task => task.id === draggedId);
        const targetIndex = tasks.findIndex(task => task.id === targetId);

        if (draggedIndex !== -1 && targetIndex !== -1) {
            const [movedTask] = tasks.splice(draggedIndex, 1);
            tasks.splice(targetIndex, 0, movedTask);

            saveTasks(tasks);
            renderTasks();
            showFeedback('Ordem da lista atualizada por arrasto.', 'success');
        }
    }
}

function addTask() {
    const taskText = taskInput.value.trim();

    if (taskText.length < 5) {
        showFeedback('Erro: A tarefa deve ter no mínimo 5 caracteres.', 'error');
        return;
    }

    const tasks = getTasks();
    const newTask = { 
        id: Date.now(), 
        text: taskText,
        pngData: null
    };
    
    tasks.push(newTask);
    saveTasks(tasks);
    
    renderTasks(); 
    showFeedback('Tarefa adicionada com sucesso!', 'success');
    taskInput.value = ''; 
}

function renderTasks() {
    const tasks = getTasks();
    taskList.innerHTML = '';

    tasks.forEach(task => {
        const li = document.createElement('li');
        li.setAttribute('data-id', task.id);
        
        li.setAttribute('draggable', true);
        li.addEventListener('dragstart', dragStart);
        li.addEventListener('dragover', dragOver);
        li.addEventListener('drop', drop);
        li.addEventListener('dragenter', dragEnter);
        li.addEventListener('dragleave', dragLeave);
        li.addEventListener('dragend', dragEnd);
        
        const taskContentDiv = document.createElement('div');
        taskContentDiv.classList.add('task-content');
        
        const textSpan = document.createElement('span');
        textSpan.classList.add('task-text');
        textSpan.textContent = task.text;
        taskContentDiv.appendChild(textSpan);

        if (task.pngData) {
            const pngIcon = document.createElement('img');
            pngIcon.src = task.pngData;
            pngIcon.classList.add('task-png');
            pngIcon.alt = 'Imagem da Tarefa';
            taskContentDiv.appendChild(pngIcon);
        }

        li.appendChild(taskContentDiv);

        const actionsDiv = document.createElement('div');
        actionsDiv.classList.add('actions');

        const pngBtn = document.createElement('button');
        pngBtn.classList.add('png-btn');
        pngBtn.textContent = task.pngData ? 'Remover PNG' : 'Inserir PNG';
        
        pngBtn.addEventListener('click', () => {
            if (task.pngData) {
                removePng(task.id);
            } else {
                triggerPngUpload(task.id);
            }
        });
        actionsDiv.appendChild(pngBtn);

        const editBtn = document.createElement('button');
        editBtn.classList.add('edit-btn');
        editBtn.textContent = 'Editar';
        editBtn.addEventListener('click', () => editTask(task.id, task.text));
        actionsDiv.appendChild(editBtn);

        const deleteBtn = document.createElement('button');
        deleteBtn.classList.add('delete-btn');
        deleteBtn.textContent = 'Excluir';
        deleteBtn.addEventListener('click', () => deleteTask(task.id));
        actionsDiv.appendChild(deleteBtn);
        
        li.appendChild(actionsDiv);
        
        taskList.appendChild(li); 
    });
}

function triggerPngUpload(taskId) {
    currentTaskWaitingForPngId = taskId;
    pngFileInput.click();
}

function removePng(id) {
    let tasks = getTasks();
    const taskIndex = tasks.findIndex(task => task.id === id);

    if (taskIndex > -1) {
        tasks[taskIndex].pngData = null;
        saveTasks(tasks);
        renderTasks();
        showFeedback('PNG removido da tarefa.', 'success');
    }
}

pngFileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];

    if (!file) {
        currentTaskWaitingForPngId = null;
        return;
    }

    if (file.type !== 'image/png') {
        showFeedback('Erro: Por favor, selecione um arquivo PNG.', 'error');
        e.target.value = null;
        currentTaskWaitingForPngId = null;
        return;
    }

    const reader = new FileReader();
    reader.onload = function(event) {
        const base64Data = event.target.result;
        
        if (currentTaskWaitingForPngId !== null) {
            let tasks = getTasks();
            const taskIndex = tasks.findIndex(task => task.id === currentTaskWaitingForPngId);

            if (taskIndex > -1) {
                tasks[taskIndex].pngData = base64Data;
                saveTasks(tasks);
                renderTasks();
                showFeedback('PNG adicionado com sucesso!', 'success');
            }
            currentTaskWaitingForPngId = null;
        }
    };

    reader.readAsDataURL(file);
    e.target.value = null;
});

function deleteTask(id) {
    let tasks = getTasks();
    tasks = tasks.filter(task => task.id !== id);
    saveTasks(tasks);
    renderTasks();
    showFeedback('Tarefa excluída com sucesso.', 'success');
}

function editTask(id, currentText) {
    const newText = prompt('Editar tarefa:', currentText);

    if (newText !== null) {
        const trimmedText = newText.trim();
        if (trimmedText.length < 5) {
            showFeedback('Erro: O novo texto deve ter no mínimo 5 caracteres.', 'error');
            return;
        }

        let tasks = getTasks();
        const taskIndex = tasks.findIndex(task => task.id === id);
        if (taskIndex > -1) {
            tasks[taskIndex].text = trimmedText;
            saveTasks(tasks);
            renderTasks();
            showFeedback('Tarefa editada com sucesso.', 'success');
        }
    } else {
        showFeedback('Edição cancelada.', 'error');
    }
}

addTaskBtn.addEventListener('click', addTask);

taskInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        addTask();
    }
});

document.addEventListener('DOMContentLoaded', renderTasks);