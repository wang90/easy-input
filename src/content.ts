// Easy Input Chrome Extension - Content Script

interface Position {
  top: number;
  left: number;
  width: number;
}

// 浮动输入框实例
let floatingInput: HTMLDivElement | null = null;
let targetElement: HTMLElement | null = null;

/**
 * 检查元素是否是可编辑元素
 */
function isEditableElement(element: EventTarget | null): boolean {
  if (!element || !(element instanceof HTMLElement)) return false;
  
  // 检查是否是 input 或 textarea
  if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
    const inputElement = element as HTMLInputElement | HTMLTextAreaElement;
    const inputType = inputElement.type?.toLowerCase() || '';
    // 排除不可编辑的 input 类型
    const nonEditableTypes = ['button', 'checkbox', 'file', 'hidden', 'image', 'radio', 'reset', 'submit'];
    return !nonEditableTypes.includes(inputType);
  }
  
  // 检查是否是 contenteditable 元素
  if (element.contentEditable === 'true') {
    return true;
  }
  
  // 检查父元素是否是 contenteditable
  let parent = element.parentElement;
  while (parent && parent !== document.body) {
    if (parent.contentEditable === 'true') {
      return true;
    }
    parent = parent.parentElement;
  }
  
  return false;
}

/**
 * 获取可编辑元素的值
 */
function getElementValue(element: HTMLElement): string {
  if (!element) return '';
  
  // 处理 input 和 textarea
  if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
    const inputElement = element as HTMLInputElement | HTMLTextAreaElement;
    return inputElement.value || '';
  }
  
  // 处理 contenteditable 元素
  if (element.contentEditable === 'true') {
    // 优先使用 innerText，保留换行等格式
    const text = element.innerText || element.textContent || '';
    return text.trim();
  }
  
  // 如果元素本身不是可编辑的，但父元素是 contenteditable，获取父元素的值
  let parent = element.parentElement;
  while (parent && parent !== document.body) {
    if (parent.contentEditable === 'true') {
      const text = parent.innerText || parent.textContent || '';
      return text.trim();
    }
    parent = parent.parentElement;
  }
  
  return '';
}

/**
 * 设置可编辑元素的值
 */
function setElementValue(element: HTMLElement, value: string): void {
  if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
    const inputElement = element as HTMLInputElement | HTMLTextAreaElement;
    inputElement.value = value;
    // 触发 input 事件
    inputElement.dispatchEvent(new Event('input', { bubbles: true }));
    inputElement.dispatchEvent(new Event('change', { bubbles: true }));
  } else if (element.contentEditable === 'true') {
    element.innerText = value;
    element.textContent = value;
    // 触发 input 事件
    element.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/**
 * 计算浮动输入框的位置
 */
function calculatePosition(element: HTMLElement): Position {
  const rect = element.getBoundingClientRect();
  const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
  const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
  
  return {
    top: rect.bottom + scrollTop + 5, // 元素下方 5px
    left: rect.left + scrollLeft,
    width: Math.max(rect.width, 300) // 最小宽度 300px
  };
}

/**
 * 创建浮动输入框
 */
function createFloatingInput(element: HTMLElement): void {
  // 如果已存在，先移除
  if (floatingInput) {
    removeFloatingInput();
  }

  const position = calculatePosition(element);
  // 获取原输入框的内容，确保能正确带入到浮动输入框中
  const currentValue = getElementValue(element);

  // 创建容器
  const container = document.createElement('div');
  container.id = 'easy-input-floating-container';
  container.className = 'easy-input-container';

  // 创建输入框
  const input = document.createElement('textarea');
  input.id = 'easy-input-floating-input';
  input.className = 'easy-input-textarea';
  // 将原输入框的内容带入到浮动输入框中
  input.value = currentValue;
  input.placeholder = currentValue ? '编辑内容...' : '在此输入或编辑内容...';
  const rows = currentValue.split('\n').length + 2; // 根据内容行数动态调整高度
  input.rows = Math.min(Math.max(rows, 3), 10); // 限制在 3-10 行之间

  // 创建按钮容器
  const buttonContainer = document.createElement('div');
  buttonContainer.className = 'easy-input-buttons';

  // 确认按钮
  const confirmBtn = document.createElement('button');
  confirmBtn.className = 'easy-input-btn easy-input-btn-confirm';
  confirmBtn.textContent = '确认';
  confirmBtn.onclick = () => {
    const value = input.value;
    setElementValue(element, value);
    removeFloatingInput();
  };

  // 取消按钮
  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'easy-input-btn easy-input-btn-cancel';
  cancelBtn.textContent = '取消';
  cancelBtn.onclick = () => {
    removeFloatingInput();
  };

  // 清空按钮
  const clearBtn = document.createElement('button');
  clearBtn.className = 'easy-input-btn easy-input-btn-clear';
  clearBtn.textContent = '清空';
  clearBtn.onclick = () => {
    input.value = '';
    input.focus();
  };

  // 组装元素
  buttonContainer.appendChild(confirmBtn);
  buttonContainer.appendChild(cancelBtn);
  buttonContainer.appendChild(clearBtn);
  
  container.appendChild(input);
  container.appendChild(buttonContainer);

  // 设置位置
  container.style.top = position.top + 'px';
  container.style.left = position.left + 'px';
  container.style.width = position.width + 'px';

  // 添加到页面
  document.body.appendChild(container);
  floatingInput = container;
  targetElement = element;

  // 自动聚焦到输入框
  setTimeout(() => {
    input.focus();
    // 如果有内容，选中所有文本方便编辑；如果没有内容，光标定位到末尾
    if (currentValue) {
      input.select();
    } else {
      input.setSelectionRange(0, 0);
    }
  }, 10);

  // 监听键盘事件
  input.addEventListener('keydown', handleKeyDown);
  
  // 监听滚动和窗口大小变化，更新位置
  window.addEventListener('scroll', updatePosition, true);
  window.addEventListener('resize', updatePosition);
}

/**
 * 更新浮动输入框位置
 */
function updatePosition(): void {
  if (floatingInput && targetElement) {
    const position = calculatePosition(targetElement);
    floatingInput.style.top = position.top + 'px';
    floatingInput.style.left = position.left + 'px';
    floatingInput.style.width = position.width + 'px';
  }
}

/**
 * 移除浮动输入框
 */
function removeFloatingInput(): void {
  if (floatingInput) {
    window.removeEventListener('scroll', updatePosition, true);
    window.removeEventListener('resize', updatePosition);
    floatingInput.remove();
    floatingInput = null;
    targetElement = null;
  }
}

/**
 * 处理键盘事件
 */
function handleKeyDown(event: KeyboardEvent): void {
  // Ctrl/Cmd + Enter 确认
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    event.preventDefault();
    if (targetElement && floatingInput) {
      const input = floatingInput.querySelector('#easy-input-floating-input') as HTMLTextAreaElement;
      if (input) {
        const value = input.value;
        setElementValue(targetElement, value);
        removeFloatingInput();
      }
    }
  }
  // Escape 取消
  else if (event.key === 'Escape') {
    event.preventDefault();
    removeFloatingInput();
  }
}

/**
 * 处理点击事件
 */
function handleClick(event: MouseEvent): void {
  const element = event.target;
  
  // 如果点击的是浮动输入框本身，不处理
  if (element instanceof HTMLElement && element.closest('#easy-input-floating-container')) {
    return;
  }

  // 检查当前页面是否被禁用（异步检查）
  if (window.EasyInputConfig) {
    window.EasyInputConfig.isPageBlocked().then(isBlocked => {
      if (isBlocked) {
        // 页面被禁用，不显示浮动输入框
        return;
      }
      // 页面未被禁用，继续处理
      if (element instanceof HTMLElement) {
        processClick(element);
      }
    }).catch(() => {
      // 如果检查失败，默认允许使用
      if (element instanceof HTMLElement) {
        processClick(element);
      }
    });
  } else {
    // 如果配置模块未加载，默认允许使用
    if (element instanceof HTMLElement) {
      processClick(element);
    }
  }
}

/**
 * 处理点击逻辑
 */
function processClick(element: HTMLElement): void {
  // 检查是否是可编辑元素
  if (isEditableElement(element)) {
    // 延迟执行，让元素先获得焦点
    setTimeout(() => {
      createFloatingInput(element);
    }, 100);
  } else {
    // 点击其他区域时，移除浮动输入框
    removeFloatingInput();
  }
}

// 监听点击事件
document.addEventListener('click', handleClick, true);

// 页面卸载时清理
window.addEventListener('beforeunload', () => {
  removeFloatingInput();
});

