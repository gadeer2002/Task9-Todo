
       
        const taskInput = document.getElementById("taskInput");
        const addBtn = document.getElementById("addBtn");
        const taskList = document.getElementById("taskList");
        const filterButtons = document.querySelectorAll("[data-filter]");
        const clearCompletedBtn = document.getElementById("clearCompletedBtn");
        const activeCount = document.getElementById("activeCount");
        const emptyState = document.getElementById("emptyState");

        const taskTag = document.getElementById("taskTag");
        const taskDue = document.getElementById("taskDue");
        const searchInput = document.getElementById("searchInput");
        const noResults = document.getElementById("noResults");
        const undoToast = document.getElementById("undoToast");
        const undoMessage = document.getElementById("undoMessage");
        const undoBtn = document.getElementById("undoBtn");

        let currentFilter = "all";

        let currentSearch = "";
        let undoStack = [];
        let undoTimer = null;

        const tagLabels = {
            personal: "شخصي",
            work: "عمل",
            study: "دراسة",
            urgent: "مهم"
        };

       
        //  دالة إضافة مهمة
       
        function addTask() {
            const text = taskInput.value.trim();

            if (text === "") {
                return;
            }

            const li = createTaskElement({
                text: text,
                completed: false,
                tag: taskTag.value,
                due: taskDue.value
            });

            taskList.appendChild(li);

            taskInput.value = "";
            taskTag.value = "";
            taskDue.value = "";
            taskInput.focus();

            updateCounter();
            updateEmptyState();

            applyFilter();

            saveTasks();
        }

        addBtn.addEventListener("click", addTask);

        taskInput.addEventListener("keydown", function(e) {
            if (e.key === "Enter") {
                addTask();
            }
        });

       
        // تبديل حالة الإكمال
       
        taskList.addEventListener("click", function(e) {
            if (e.target.classList.contains("task-checkbox")) {
                const li = e.target.closest(".task-item");

                li.classList.toggle("completed");

                updateCounter();

                updateDueState(li);

                applyFilter();

                saveTasks();
            }
        });

       
        //  حذف المهمة مع حركة (Animation)
       
        taskList.addEventListener("click", function(e) {
            if (e.target.classList.contains("delete-btn")) {
                const li = e.target.closest(".task-item");

                if (li.classList.contains("removing")) {
                    return;
                }

                rememberDeleted([li]);

                li.classList.add("removing");

                setTimeout(function() {
                    li.remove();

                    updateCounter();
                    updateEmptyState();
                    applyFilter();

                    saveTasks();
                }, 300);
            }
        });

       
        //  تصفية المهام
       
        filterButtons.forEach(function(btn) {
            btn.addEventListener("click", function() {
                const filter = btn.dataset.filter;

                filterButtons.forEach(function(b) {
                    b.classList.remove("active");
                });

                btn.classList.add("active");

                currentFilter = filter;

                applyFilter();
            });
        });

        function applyFilter() {
            const tasks = taskList.querySelectorAll(".task-item");
            let visibleCount = 0;

            tasks.forEach(function(task) {
                const isCompleted = task.classList.contains("completed");

                let matchesFilter = true;
                if (currentFilter === "active") {
                    matchesFilter = !isCompleted;
                } else if (currentFilter === "completed") {
                    matchesFilter = isCompleted;
                }

                const searchableText = (getTaskText(task) + " " + (tagLabels[task.dataset.tag] || "")).toLowerCase();
                const matchesSearch = searchableText.includes(currentSearch);

                if (matchesFilter && matchesSearch) {
                    task.style.display = "flex";
                    visibleCount++;
                } else {
                    task.style.display = "none";
                }
            });

            noResults.style.display = (tasks.length > 0 && visibleCount === 0) ? "block" : "none";
        }

       
        //  تعديل المهمة بالنقر المزدوج
       
        taskList.addEventListener("dblclick", function(e) {
            if (e.target.classList.contains("task-text")) {
                const span = e.target;

                const oldText = span.textContent;

                const input = document.createElement("input");
                input.type = "text";
                input.className = "task-text-input";

                input.value = oldText;

                span.replaceWith(input);

                input.focus();
                input.select();

                let finished = false;

                function finishEditing() {
                    if (finished) {
                        return;
                    }
                    finished = true;

                    const newText = input.value.trim();

                    if (newText !== "") {
                        const newSpan = document.createElement("span");
                        newSpan.className = "task-text";
                        newSpan.textContent = newText;

                        input.replaceWith(newSpan);
                    } else {
                        const li = input.closest(".task-item");
                        rememberDeleted([li], oldText);
                        li.remove();
                        updateCounter();
                        updateEmptyState();
                    }

                    applyFilter();

                    saveTasks();
                }

                input.addEventListener("blur", finishEditing);
                input.addEventListener("keydown", function(event) {
                    if (event.key === "Enter") {
                        finishEditing();
                    }
                });
            }
        });

       
        //  تحديث عدّاد المهام
       
        function updateCounter() {
            const count = document.querySelectorAll(".task-item:not(.completed)").length;

            activeCount.textContent = count;
        }

       
        //  حذف جميع المهام المكتملة
       
        clearCompletedBtn.addEventListener("click", function() {
            const completedTasks = Array.from(
                taskList.querySelectorAll(".task-item.completed:not(.removing)")
            );

            if (completedTasks.length === 0) {
                return;
            }

            rememberDeleted(completedTasks);

            completedTasks.forEach(function(task) {
                task.classList.add("removing");
            });

            setTimeout(function() {
                completedTasks.forEach(function(task) {
                    task.remove();
                });

                updateCounter();
                updateEmptyState();
                applyFilter();

                saveTasks();
            }, 300);
        });

       
       
        function updateEmptyState() {
            const tasks = taskList.querySelectorAll(".task-item");
            if (tasks.length === 0) {
                emptyState.style.display = "block";
            } else {
                emptyState.style.display = "none";
            }
        }

       
        // تحديات إضافية       

        function createTaskElement(task) {
            const li = document.createElement("li");
            li.className = "task-item";

            li.innerHTML =
                '<span class="drag-handle" title="اسحب لإعادة الترتيب">⠿</span>' +
                '<input type="checkbox" class="task-checkbox">' +
                '<span class="task-text"></span>' +
                '<button class="delete-btn">حذف</button>';

            li.querySelector(".task-text").textContent = task.text;

            if (task.completed) {
                li.classList.add("completed");
                li.querySelector(".task-checkbox").checked = true;
            }

            const deleteBtn = li.querySelector(".delete-btn");

            if (task.tag && tagLabels[task.tag]) {
                li.dataset.tag = task.tag;

                const tagBadge = document.createElement("span");
                tagBadge.className = "task-tag tag-" + task.tag;
                tagBadge.textContent = tagLabels[task.tag];
                li.insertBefore(tagBadge, deleteBtn);
            }

            if (task.due && /^\d{4}-\d{2}-\d{2}$/.test(task.due)) {
                li.dataset.due = task.due;

                const dueBadge = document.createElement("span");
                dueBadge.className = "task-due";
                li.insertBefore(dueBadge, deleteBtn);
                updateDueState(li);
            }

            return li;
        }

        function getTaskText(li) {
            const textEl = li.querySelector(".task-text") || li.querySelector(".task-text-input");
            if (!textEl) {
                return "";
            }
            return textEl.tagName === "INPUT" ? textEl.value : textEl.textContent;
        }

        function getTaskData(li, textOverride) {
            return {
                text: textOverride !== undefined ? textOverride : getTaskText(li),
                completed: li.classList.contains("completed"),
                tag: li.dataset.tag || "",
                due: li.dataset.due || ""
            };
        }

        function activeTaskItems() {
            return Array.from(taskList.querySelectorAll(".task-item:not(.removing)"));
        }

       
        // التحدي 1: حفظ المهام في localStorage
       
        function saveTasks() {
            const tasks = activeTaskItems().map(function(li) {
                return getTaskData(li);
            });

            try {
                localStorage.setItem("todos", JSON.stringify(tasks));
            } catch (error) {
            }
        }

        function loadTasks() {
            let tasks = [];

            try {
                tasks = JSON.parse(localStorage.getItem("todos")) || [];
            } catch (error) {
                tasks = [];
            }

            if (!Array.isArray(tasks)) {
                return;
            }

            tasks.forEach(function(task) {
                if (task && typeof task.text === "string" && task.text.trim() !== "") {
                    taskList.appendChild(createTaskElement(task));
                }
            });
        }

       
        // التحدي 2: السحب والإفلات 
       
        taskList.addEventListener("mousedown", function(e) {
            if (e.target.classList.contains("drag-handle")) {
                e.target.closest(".task-item").draggable = true;
            }
        });

        document.addEventListener("mouseup", function() {
            taskList.querySelectorAll('.task-item[draggable="true"]').forEach(function(li) {
                li.draggable = false;
            });
        });

        taskList.addEventListener("dragstart", function(e) {
            const li = e.target.closest(".task-item");
            if (!li) {
                return;
            }
            li.classList.add("dragging");
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData("text/plain", getTaskText(li));
        });

        taskList.addEventListener("dragover", function(e) {
            const dragging = taskList.querySelector(".dragging");
            if (!dragging) {
                return;
            }

            e.preventDefault();

            const afterElement = getDragAfterElement(e.clientY);
            taskList.insertBefore(dragging, afterElement);
        });

        taskList.addEventListener("dragend", function(e) {
            const li = e.target.closest(".task-item");
            if (li) {
                li.classList.remove("dragging");
                li.draggable = false;
            }
            saveTasks();
        });

        function getDragAfterElement(y) {
            const items = Array.from(
                taskList.querySelectorAll(".task-item:not(.dragging):not(.removing)")
            ).filter(function(li) {
                return li.style.display !== "none";
            });

            let closest = { offset: Number.NEGATIVE_INFINITY, element: null };

            items.forEach(function(li) {
                const box = li.getBoundingClientRect();
                const offset = y - box.top - box.height / 2;
                if (offset < 0 && offset > closest.offset) {
                    closest = { offset: offset, element: li };
                }
            });

            return closest.element;
        }
        
        // التحدي 4: تواريخ استحقاق للمهام
       
        function todayString() {
            const now = new Date();
            const month = String(now.getMonth() + 1).padStart(2, "0");
            const day = String(now.getDate()).padStart(2, "0");
            return now.getFullYear() + "-" + month + "-" + day;
        }

        function updateDueState(li) {
            const dueBadge = li.querySelector(".task-due");
            if (!dueBadge) {
                return;
            }

            const due = li.dataset.due;
            const parts = due.split("-");
            let text = "📅 " + parts[2] + "/" + parts[1] + "/" + parts[0];

            dueBadge.classList.remove("overdue", "due-today");

            if (!li.classList.contains("completed")) {
                if (due < todayString()) {
                    dueBadge.classList.add("overdue");
                    text += " (متأخرة)";
                } else if (due === todayString()) {
                    dueBadge.classList.add("due-today");
                    text += " (اليوم)";
                }
            }

            dueBadge.textContent = text;
        }

       
        // التحدي 5: البحث / التصفية حسب النص
       
        searchInput.addEventListener("input", function() {
            currentSearch = searchInput.value.trim().toLowerCase();
            applyFilter();
        });

       
        // التحدي 6: التراجع 
        function rememberDeleted(items, textOverride) {
            const all = activeTaskItems();

            const batch = items.map(function(li) {
                return {
                    data: getTaskData(li, items.length === 1 ? textOverride : undefined),
                    index: all.indexOf(li)
                };
            });

            batch.sort(function(a, b) {
                return a.index - b.index;
            });

            undoStack.push(batch);
            if (undoStack.length > 10) {
                undoStack.shift();
            }

            showUndoToast(batch.length);
        }

        function showUndoToast(count) {
            undoMessage.textContent = count === 1 ? "تم حذف المهمة" : "تم حذف " + count + " مهام";
            undoToast.classList.add("show");

            clearTimeout(undoTimer);
            undoTimer = setTimeout(hideUndoToast, 6000);
        }

        function hideUndoToast() {
            undoToast.classList.remove("show");
        }

        function undoDelete() {
            const batch = undoStack.pop();
            if (!batch) {
                return;
            }

            batch.forEach(function(item) {
                const li = createTaskElement(item.data);
                const siblings = activeTaskItems();

                if (item.index >= 0 && item.index < siblings.length) {
                    taskList.insertBefore(li, siblings[item.index]);
                } else {
                    taskList.appendChild(li);
                }
            });

            updateCounter();
            updateEmptyState();
            applyFilter();
            saveTasks();

            if (undoStack.length > 0) {
                showUndoToast(undoStack[undoStack.length - 1].length);
            } else {
                hideUndoToast();
            }
        }

        undoBtn.addEventListener("click", undoDelete);

        document.addEventListener("keydown", function(e) {
            const inField = e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" ||
                            e.target.tagName === "SELECT";

            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !inField) {
                e.preventDefault();
                undoDelete();
            }
        });

        loadTasks();
        updateCounter();
        updateEmptyState();
        applyFilter();

