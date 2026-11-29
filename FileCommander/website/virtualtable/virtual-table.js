"use strict";
(() => {
  // src/components/Scrollbar.ts
  var minScrollbarGripSize = 20;
  var Scrollbar = class extends HTMLElement {
    #scrollbarGripTop = 0;
    #scrollPosition = 0;
    count = 0;
    displayCount = 0;
    range = 1;
    gripHeight = 0;
    grip;
    constructor() {
      super();
      this.scrollPosition = 0;
    }
    connectedCallback() {
      this.id = "scrollbar";
      this.grip = document.createElement("div");
      this.grip.id = "grip";
      this.addEventListener("mousedown", (evt) => this.onPageMouseDown(evt));
      this.grip.addEventListener("mousedown", (evt) => this.onGripMouseDown(evt));
      this.appendChild(this.grip);
      const style = document.createElement("style");
      style.textContent = `
            #scrollbar {
                width: var(--vtc-scrollbar-width);
                right: 0px;
                position: absolute;
                overflow: hidden;
                background-color: transparent;
                outline-width: 0px;
                outline-style: none;    
                -webkit-user-select: none;
                user-select: none;
                display: flex;
                flex-direction: column;
                transition: transform 0.3s, Opacity 0.3s;
                transform-origin: right top;
                bottom: 0px;    
            }
            #scrollbar.hidden {
                transform: scale(0);
                opacity: 0;            
            }
            #grip {
                position: absolute;
                border-radius: var(--vtc-scrollbar-grip-radius);
                background-color: var(--vtc-scrollbar-grip-color);
                width: var(--vtc-scrollbar-grip-width);
                right: var(--vtc-scrollbar-grip-right);
                transition: background-color 0.5s, width 0.5s;    
            }
            #grip:active {
                background-color: var(--vtc-scrollbar-grip-active-color);
                width: calc(100% - var(--vtc-scrollbar-grip-right));
                transition: background-color 0s;
            }
            #scrollbar:hover #grip {
                width: calc(100% - var(--vtc-scrollbar-grip-right));
            }`;
      this.appendChild(style);
    }
    get scrollbarGripTop() {
      return this.#scrollbarGripTop;
    }
    set scrollbarGripTop(val) {
      this.#scrollbarGripTop = val;
      this.grip?.style.setProperty("top", `${val}px`);
    }
    get scrollPosition() {
      return this.#scrollPosition;
    }
    set scrollPosition(val) {
      this.#scrollPosition = val;
      this.scrollbarGripTop = this.getScrollbarGripTop();
    }
    setHeightOffset(headerHeight) {
      this.style.setProperty("height", `calc(100% - ${headerHeight}px)`);
    }
    onPageMouseDown(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      const action = () => {
        let newPosition = this.#scrollPosition;
        if (evt.offsetY <= this.scrollbarGripTop) {
          if (evt.offsetY < this.scrollbarGripTop)
            newPosition -= this.displayCount;
          this.scrollPosition = Math.max(newPosition, 0);
          this.emitScrollPosition(this.scrollPosition);
        } else {
          if (evt.offsetY > this.scrollbarGripTop + this.gripHeight)
            newPosition += this.displayCount;
          this.scrollPosition = Math.min(this.range - 1, newPosition);
          this.emitScrollPosition(this.scrollPosition);
        }
      };
      const mouseRepeat = (action2) => {
        action2();
        let interval = 0;
        const timeout = setTimeout(() => interval = setInterval(() => action2(), 50), 600);
        const mouseUp = () => {
          window.removeEventListener("mouseup", mouseUp);
          clearTimeout(timeout);
          if (interval)
            clearInterval(interval);
        };
        window.addEventListener("mouseup", mouseUp);
      };
      mouseRepeat(action);
    }
    onGripMouseDown(evt) {
      const pixelRange = this.offsetHeight - this.gripHeight + 1;
      const maxPosition = this.count - this.displayCount;
      const startPos = evt.y - this.scrollbarGripTop;
      const onmove = (evt2) => {
        const delta = evt2.y - startPos;
        if (pixelRange) {
          const factor = Math.min(1, Math.max(0, delta * 1 / pixelRange));
          this.emitScrollPosition(Math.floor(factor * maxPosition));
        }
        evt2.preventDefault();
        evt2.stopPropagation();
      };
      const onup = () => {
        window.removeEventListener("mousemove", onmove, true);
        window.removeEventListener("mouseup", onup, true);
      };
      window.addEventListener("mousemove", onmove, true);
      window.addEventListener("mouseup", onup, true);
      evt.stopPropagation();
    }
    emitScrollPosition(pos) {
      const event = new CustomEvent("scrollbar-scrolled", {
        bubbles: false,
        cancelable: false,
        detail: { pos }
      });
      this.dispatchEvent(event);
    }
    setCount(val) {
      this.count = val;
      this.range = this.setRange();
      this.gripHeight = this.getGripHeight();
      this.scrollbarGripTop = this.getScrollbarGripTop();
    }
    setDisplayCount(val) {
      this.displayCount = val;
      this.range = this.setRange();
      this.gripHeight = this.getGripHeight();
      this.scrollbarGripTop = this.getScrollbarGripTop();
    }
    setRange() {
      const range = Math.max(0, this.count - this.displayCount);
      console.log("range", range);
      if (range > 0)
        this.classList.remove("hidden");
      else
        this.classList.add("hidden");
      return range;
    }
    getGripHeight() {
      const height = Math.max(
        this.offsetHeight * (this.displayCount / this.count || 1),
        minScrollbarGripSize
      );
      this.grip.style.setProperty("height", `${height}px`);
      return height;
    }
    getScrollbarGripTop() {
      return (this.offsetHeight - this.gripHeight) * (this.scrollPosition / this.range);
    }
  };
  customElements.define("scroll-bar", Scrollbar);

  // src/components/ColumnsHeader.ts
  var ColumnsHeader = class {
    tableHeadRow;
    columns = [];
    sortIndex = -1;
    sortDescending = true;
    subColumn = false;
    dragging = false;
    draggingReady = false;
    sort;
    onColumnWidthChange;
    constructor(tableHeadRow, sort, onColumnWidthChange) {
      this.tableHeadRow = tableHeadRow;
      this.tableHeadRow.addEventListener("mousemove", (evt) => this.onMouseMove(evt));
      this.tableHeadRow.addEventListener("mousedown", (evt) => this.onMouseDown(evt));
      this.sort = sort;
      this.onColumnWidthChange = onColumnWidthChange;
    }
    setColumns(columns) {
      this.columns = columns;
      while (this.tableHeadRow.lastElementChild)
        this.tableHeadRow.removeChild(this.tableHeadRow.lastElementChild);
      columns.forEach((item, idx) => {
        const th = document.createElement("th");
        th.onclick = (evt) => this.onColumnClick(idx, evt);
        if (item.subColumn) {
          const div = document.createElement("div");
          div.classList.add("subColumns");
          const col = document.createElement("span");
          col.textContent = item.text;
          col.classList.add("subColumnName");
          div.appendChild(col);
          const subcol = document.createElement("span");
          subcol.textContent = item.subColumn;
          subcol.classList.add("subColumn");
          div.appendChild(subcol);
          th.appendChild(div);
        } else
          th.textContent = item.text;
        if (item.isRightAligned)
          th.classList.add("rightAligned");
        else
          th.classList.remove("rightAligned");
        if (item.sortable)
          th.classList.add("sortable");
        this.tableHeadRow.appendChild(th);
      });
    }
    setWidths(widths) {
      const ths = Array.from(this.tableHeadRow.children);
      ths.forEach((th, idx) => th.style.width = `${widths[idx]}%`);
    }
    isRightAligned(idx) {
      return !!this.columns[idx].isRightAligned;
    }
    onMouseMove(evt) {
      const target = evt.target;
      const element = target.tagName == "TH" ? evt.target : target.parentElement?.parentElement;
      const thWidth = element.clientWidth + element.clientLeft;
      const mouseX = evt.offsetX + element.clientLeft;
      const trRect = element.parentElement.getBoundingClientRect();
      const absoluteRight = trRect.width + trRect.x;
      let dr = (mouseX < 3 || mouseX > thWidth - 4) && evt.pageX - trRect.x > 4 && evt.pageX < absoluteRight - 4;
      if (dr && target.tagName != "TH") {
        const first = target.style.flexGrow == "1";
        if (first && mouseX > thWidth - 4 || !first && mouseX < 3)
          dr = false;
      }
      this.draggingReady = dr;
      document.body.style.cursor = dr ? "ew-resize" : "auto";
    }
    onMouseDown(evt) {
      if (!this.draggingReady)
        return;
      this.dragging = true;
      const th = evt.target;
      const mouseX = evt.offsetX + th.clientLeft;
      const dragleft = mouseX < 3;
      const startDragPosition = evt.pageX;
      const targetColumn = th.closest("th");
      const currentHeader = dragleft ? targetColumn?.previousElementSibling : targetColumn;
      if (!currentHeader)
        return;
      const nextHeader = currentHeader.nextElementSibling;
      if (!nextHeader)
        return;
      const currentLeftWidth = currentHeader?.offsetWidth;
      const sumWidth = currentLeftWidth + nextHeader?.offsetWidth;
      const onmove = (evt2) => {
        document.body.style.cursor = "ew-resize";
        let diff = evt2.pageX - startDragPosition;
        if (currentLeftWidth + diff < 15)
          diff = 15 - currentLeftWidth;
        else if (diff > sumWidth - currentLeftWidth - 15)
          diff = sumWidth - currentLeftWidth - 15;
        const getCombinedWidth = (column, nextColumn) => {
          const firstWidth = column.style.width ? parseFloat(column.style.width.substring(0, column.style.width.length - 1)) : 100 / this.columns.length;
          const secondWidth = nextColumn.style.width ? parseFloat(nextColumn.style.width.substring(0, nextColumn.style.width.length - 1)) : 100 / this.columns.length;
          return firstWidth + secondWidth;
        };
        const combinedWidth = getCombinedWidth(currentHeader, nextHeader);
        let leftWidth = currentLeftWidth + diff;
        let rightWidth = sumWidth - currentLeftWidth - diff;
        const factor = combinedWidth / sumWidth;
        leftWidth = leftWidth * factor;
        rightWidth = rightWidth * factor;
        currentHeader.style.width = leftWidth + "%";
        nextHeader.style.width = rightWidth + "%";
        evt2.preventDefault();
      };
      const onup = (evt2) => {
        const preventClickOnResetting = () => setTimeout(() => this.dragging = false);
        const getWidths = () => {
          const ths = Array.from(this.tableHeadRow.children);
          return ths.map(
            (th2) => th2.style.width ? parseFloat(th2.style.width.substring(0, th2.style.width.length - 1)) : 100 / this.columns.length
          );
        };
        window.removeEventListener("mousemove", onmove);
        window.removeEventListener("mouseup", onup);
        document.body.style.cursor = "auto";
        if (this.onColumnWidthChange)
          this.onColumnWidthChange(getWidths());
        preventClickOnResetting();
        evt2.preventDefault();
        evt2.stopPropagation();
      };
      window.addEventListener("mousemove", onmove);
      window.addEventListener("mouseup", onup);
      evt.preventDefault();
      evt.stopPropagation();
    }
    onColumnClick(idx, evt) {
      if (this.dragging)
        return;
      if (this.columns[idx].sortable) {
        const ths = Array.from(this.tableHeadRow.children);
        if (this.sortIndex != -1) {
          if (!this.columns[this.sortIndex].subColumn)
            ths[this.sortIndex].classList.remove(this.sortDescending ? "sortDescending" : "sortAscending");
          else {
            const firstChild = ths[this.sortIndex].firstChild;
            if (this.subColumn)
              firstChild.lastElementChild.classList.remove(this.sortDescending ? "sortDescending" : "sortAscending");
            else
              firstChild.firstChild.classList.remove(this.sortDescending ? "sortDescending" : "sortAscending");
          }
        }
        this.sortDescending = !this.sortDescending;
        this.subColumn = false;
        if (!this.columns[idx].subColumn)
          ths[idx].classList.add(this.sortDescending ? "sortDescending" : "sortAscending");
        else {
          const target = evt.target;
          if (target.classList.contains("subColumn")) {
            this.subColumn = true;
            target.classList.add(this.sortDescending ? "sortDescending" : "sortAscending");
          } else
            target.classList.add(this.sortDescending ? "sortDescending" : "sortAscending");
        }
        if (this.sort)
          this.sort({
            index: idx,
            subColumn: this.subColumn || void 0,
            descending: this.sortDescending
          });
        this.sortIndex = idx;
      }
    }
  };

  // src/components/VirtualTable.ts
  var VirtualTable = class extends HTMLElement {
    #offset = 0;
    #currentPosition = 0;
    itemHeight = 0;
    visualItemsCount = 0;
    items = [];
    shadow;
    root;
    table;
    tableHead;
    tableHeadRow;
    tableBody;
    columnsHeader;
    scrollbar;
    onSort;
    onColumnWidthChange;
    constructor() {
      super();
      const style = document.createElement("style");
      document.head.appendChild(style);
      style.textContent = `:root {
            --vtc-current-color: lightgray;
            --vtc-current-focus-color: red;
            --vtc-font-size: 100%;
            --vtc-selected-background-color: blue;
            --vtc-scrollbar-width: 12px;

            --vtc-scrollbar-grip-width: 4px;
            --vtc-scrollbar-grip-radius: 999px;
            --vtc-scrollbar-grip-color: gray;
            --vtc-scrollbar-grip-active-color: var(--vtc-selected-background-color);
            --vtc-scrollbar-grip-right: 1px;
            
            --vtc-scrollbar-border-color: gray;
            --vtc-scrollbar-border-width: 1px;
            --vtc-scrollbar-background-color: white;
            --vtc-scrollbar-button-background-color: white;
            --vtc-scrollbar-button-color: #666;
            --vtc-scrollbar-button-hover-color: #555
            --vtc-scrollbar-button-active-color: #444
            --vtc-scrollbar-button-hover-background-color: rgb(209, 209, 209);
            --vtc-scrollbar-button-active-background-color: #aaa;
            --vtc-scrollbar-grip-color: rgb(209, 209, 209); 
            --vtc-scrollbar-grip-hover-color: #bbb;
            --vtc-scrollbar-right-margin: 15px;
            --vtc-caption-color: gray;
            --vtc-caption-background-color: #efefef;
            --vtc-caption-background-hover-color: lightgray;
            --vtc-caption-separator-color: white;
        }
        @media (prefers-color-scheme: dark) {
            :root {
                --vtc-caption-background-color: #212121;
            }
        }`;
    }
    get currentPosition() {
      return this.#currentPosition;
    }
    set currentPosition(val) {
      this.#currentPosition = val;
      this.onPositionChanged();
    }
    set offset(val) {
      if (this.#offset != val)
        this.scrollbar.scrollPosition = val;
      this.#offset = val;
    }
    get offset() {
      return this.#offset;
    }
    connectedCallback() {
      this.shadow = this.attachShadow({ mode: "open" });
      this.root = document.createElement("div");
      this.root.id = "root";
      this.root.setAttribute("tabindex", "0");
      this.root.addEventListener("keydown", (evt) => this.onKeyDown(evt));
      this.root.addEventListener("wheel", (evt) => this.onWheel(evt));
      this.table = document.createElement("table");
      this.tableHead = document.createElement("thead");
      this.tableHeadRow = document.createElement("tr");
      this.columnsHeader = new ColumnsHeader(this.tableHeadRow, (evt) => this.onSort?.(evt), (evt) => this.onColumnWidthChange?.(evt));
      this.tableHead.appendChild(this.tableHeadRow);
      this.table.appendChild(this.tableHead);
      this.tableBody = document.createElement("tbody");
      this.tableBody.addEventListener("mousedown", (evt) => this.onMouseDown(evt));
      this.tableBody.addEventListener("dblclick", () => this.onSelected());
      this.table.appendChild(this.tableBody);
      this.root.appendChild(this.table);
      this.scrollbar = document.createElement("scroll-bar");
      this.scrollbar.addEventListener("scrollbar-scrolled", (evt) => this.onScrolled(evt));
      this.root.appendChild(this.scrollbar);
      this.shadow.appendChild(this.root);
      this.setAttribute("tabindex", "0");
      this.addEventListener("focus", () => this.root.focus());
      const resizeObserver = new ResizeObserver(() => this.onResize());
      resizeObserver.observe(this.root);
      const style = document.createElement("style");
      style.textContent = `
            #root {
                overflow: hidden;
                position: absolute;
                width: 100%;
                height: 100%;
                outline: none;
            }
            table {
                border-spacing: 0px;
                table-layout: fixed;
                width: 100%;        
            }
            td {
                padding-left: 6px;
                text-overflow: ellipsis;
                overflow: hidden;
                white-space: nowrap;
                -webkit-user-select: none;
                user-select: none;
                transition: padding-right .4s;
            }
            td:first-child {
                padding-left: 1px;
            }
            th.rightAligned {
                text-align: right;
            }
            td.rightAligned {
                text-align: right;
                padding-right: 5px;
            }
            tr.isCurrent {
                outline-color: var(--vtc-current-color);
                outline-width: 1px;
                outline-style: solid;
                outline-offset: -1px;    
            }
            .scrollbarActive tr td:last-child {
                padding-right: calc(3px + var(--vtc-scrollbar-right-margin));
            }                
            thead {
                color: var(--vtr-caption-color);
                background-color: var(--vtc-caption-background-color);
            }
            th {
                text-overflow: ellipsis;
                -webkit-user-select: none;
                user-select: none;
                text-align: left;
                font-weight: normal;
                border-left-style: solid;
                border-left-width: 1px;
                border-left-color: var(--vtc-caption-separator-color);
                padding-left: 5px;
                padding-right: 5px;
                overflow: hidden;
                white-space: nowrap;
            }
            th:first-child {
                border-left-width: 0px;
            }
            #root:has(#scrollbar:hover) tr td:last-child, #root:has(#grip:active) tr td:last-child {
                padding-right: calc(3px + var(--vtc-scrollbar-right-margin));
            }
            th.sortable, th.sortable span {
                background-color: transparent;
                transition: background-color 0.3s;
            }
            th.sortable:hover:not(:has(span:hover))  {
                background-color: var(--vtc-caption-background-hover-color);
            }
            th.sortable span:hover {
                background-color: var(--vtc-caption-background-hover-color);
            }
            .sortable .sortAscending:before, .sortable.sortAscending:before {
                position: relative;
                bottom: 11px;
                border-left: 4px solid transparent;
                border-right: 4px solid transparent;
                border-bottom: 6px solid var(--vtc-caption-color);
                content: '';
                margin-right: 5px;
            }
            .sortable .sortDescending:before, .sortable.sortDescending:before {
                position: relative;
                top: 10px;
                border-left: 4px solid transparent;
                border-right: 4px solid transparent;
                border-top: 6px solid var(--vtc-caption-color);
                content: '';
                margin-right: 5px;
            }
            th .subColumns {
                display: flex;
            }
            th .subColumnName {
                flex-grow: 1;
            }
            #root:focus tr.isCurrent {
                outline-color: var(--vtc-current-focus-color);
            }`;
      this.shadow.appendChild(style);
    }
    setColumns(columns) {
      this.columnsHeader.setColumns(columns);
      this.scrollbar.setHeightOffset(this.tableHeadRow.clientHeight);
    }
    setColumnWidths(widths) {
      this.columnsHeader.setWidths(widths);
    }
    setOnSort(cb) {
      this.onSort = cb;
    }
    setOnColumnWidthChange(cb) {
      this.onColumnWidthChange = cb;
    }
    setItems(items, dontResetPosition = false) {
      this.#currentPosition = 0;
      if (!dontResetPosition)
        this.onPositionChanged();
      this.offset = 0;
      this.items = items;
      if (this.itemHeight == 0)
        this.measure();
      this.scrollbar.setCount(this.items.length);
      while (this.tableBody.lastElementChild)
        this.tableBody.removeChild(this.tableBody.lastElementChild);
      const count = this.getVisualItems();
      items.filter((_, idx) => idx <= count).forEach((item, idx) => {
        const tr = this.createItem(item, idx);
        this.tableBody.appendChild(tr);
      });
    }
    getItems() {
      return this.items;
    }
    setPosition(newPos) {
      const up = newPos < this.currentPosition;
      newPos = up ? Math.max(newPos, 0) : Math.min(newPos, this.items.length - 1);
      const delta = this.scrollToPosition(newPos, up);
      const elements = Array.from(this.tableBody.children);
      const element = elements[this.currentPosition - this.offset];
      if (element)
        element.classList.remove("isCurrent");
      const newElement = elements[newPos - this.offset];
      newElement.classList.add("isCurrent");
      this.currentPosition = newPos;
    }
    getPosition() {
      return this.currentPosition;
    }
    async setStylesheet(cssUrl) {
      const res = await fetch(cssUrl);
      const cssText = await res.text();
      const style = document.createElement("style");
      style.textContent = cssText;
      this.shadow.append(style);
    }
    refresh() {
      const elements = Array.from(this.tableBody.children);
      elements.forEach((element, idx) => this.renderRowItem(element, this.items[this.offset + idx]));
    }
    measure() {
      var tr = this.createRowItem();
      this.measureRowItem(tr);
      this.tableBody.appendChild(tr);
      this.itemHeight = tr.clientHeight;
      this.visualItemsCount = this.getVisualItems();
      this.scrollbar.setDisplayCount(this.visualItemsCount);
    }
    getVisualItems() {
      return Math.floor((this.root.clientHeight - this.tableHead.clientHeight) / this.itemHeight);
    }
    scrollToOffset() {
      const elements = Array.from(this.tableBody.children);
      elements.forEach((element, idx) => {
        this.checkCurrentItem(element, this.offset + idx);
        this.renderRowItem(element, this.items[this.offset + idx]);
      });
    }
    createRowItem() {
      const event = new CustomEvent("create-rowitem", {
        bubbles: false,
        cancelable: false,
        detail: { tr: null }
      });
      this.dispatchEvent(event);
      return event.detail.tr;
    }
    measureRowItem(tr) {
      const event = new CustomEvent("measure-rowitem", {
        bubbles: false,
        cancelable: false,
        detail: { tr }
      });
      this.dispatchEvent(event);
    }
    renderRowItem(tr, item) {
      if (item) {
        tr.style.setProperty("display", "");
        const event = new CustomEvent("render-rowitem", {
          bubbles: false,
          cancelable: false,
          detail: { tr, item }
        });
        this.dispatchEvent(event);
        const tds = Array.from(tr.children);
        tds.forEach((td, idx) => {
          if (this.columnsHeader.isRightAligned(idx))
            td.classList.add("rightAligned");
          else
            td.classList.remove("rightAligned");
        });
      } else
        tr.style.setProperty("display", "none");
    }
    scrollRows(up) {
      if (!up) {
        if (this.offset + this.visualItemsCount >= this.items.length)
          return;
        this.offset++;
        const recycled = this.tableBody.firstElementChild;
        recycled.remove();
        this.checkCurrentItem(recycled, this.offset + this.visualItemsCount);
        this.renderRowItem(recycled, this.items[this.offset + this.visualItemsCount]);
        this.tableBody.appendChild(recycled);
      } else {
        if (this.offset <= 0)
          return;
        this.offset--;
        const recycled = this.tableBody.lastElementChild;
        recycled.remove();
        this.checkCurrentItem(recycled, this.offset);
        this.renderRowItem(recycled, this.items[this.offset]);
        this.tableBody.insertBefore(recycled, this.tableBody.firstElementChild);
      }
    }
    onResize() {
      if (this.items.length == 0)
        return;
      const itemsCount = this.visualItemsCount;
      this.visualItemsCount = this.getVisualItems();
      this.scrollbar.setDisplayCount(this.visualItemsCount);
      const elements = Array.from(this.tableBody.children);
      var tooMuch = elements.length - this.visualItemsCount - 1;
      if (tooMuch > 0) {
        for (let i = 0; i < tooMuch; i++) {
          const recycled = this.tableBody.lastElementChild;
          recycled.remove();
        }
      } else if (tooMuch < 0) {
        for (let i = 0; i < -tooMuch && itemsCount + i < this.items.length; i++) {
          const tr = this.createItem(this.items[itemsCount + i + 1 + this.offset], -1);
          this.tableBody.appendChild(tr);
        }
      }
      this.setPosition(this.currentPosition);
    }
    onKeyDown(evt) {
      if (evt.key == "ArrowDown") {
        evt.preventDefault();
        evt.stopPropagation();
        this.setPosition(this.currentPosition + 1);
      } else if (evt.key == "ArrowUp") {
        evt.preventDefault();
        evt.stopPropagation();
        this.setPosition(this.currentPosition - 1);
      } else if (evt.key == "PageDown") {
        evt.preventDefault();
        evt.stopPropagation();
        this.setPosition(this.currentPosition + this.visualItemsCount - 1);
      } else if (evt.key == "PageUp") {
        evt.preventDefault();
        evt.stopPropagation();
        this.setPosition(this.currentPosition - this.visualItemsCount + 1);
      } else if (evt.key == "End" && !evt.shiftKey && !evt.ctrlKey) {
        evt.preventDefault();
        evt.stopPropagation();
        this.offset = Math.max(this.items.length - this.visualItemsCount, 0);
        this.currentPosition = this.items.length - 1;
        this.scrollToOffset();
      } else if (evt.key == "Home" && !evt.shiftKey && !evt.ctrlKey) {
        evt.preventDefault();
        evt.stopPropagation();
        this.offset = 0;
        this.currentPosition = 0;
        this.scrollToOffset();
      } else if (evt.key == "Enter" && !evt.altKey && !evt.ctrlKey) {
        evt.preventDefault();
        evt.stopPropagation();
        this.onSelected();
      }
    }
    onMouseDown(evt) {
      const rect = this.table.getBoundingClientRect();
      const y = evt.clientY - rect.top;
      const index = Math.floor((y - this.tableHead.clientHeight) / this.itemHeight);
      const elements = Array.from(this.tableBody.children);
      let element = elements[this.currentPosition - this.offset];
      if (element)
        element.classList.remove("isCurrent");
      element = elements[index];
      if (element)
        element.classList.add("isCurrent");
      this.currentPosition = index + this.offset;
    }
    onWheel(evt) {
      const delta = evt.deltaY / Math.abs(evt.deltaY) * 3;
      if (this.items.length > this.visualItemsCount && !Number.isNaN(delta)) {
        this.scrollRows(delta < 0);
        this.scrollRows(delta < 0);
        this.scrollRows(delta < 0);
      }
    }
    onScrolled(evt) {
      const pos = evt.detail.pos;
      const scroll = this.offset != pos;
      this.offset = pos;
      if (scroll)
        this.scrollToOffset();
    }
    onPositionChanged() {
      if (this.currentPosition == Infinity || this.currentPosition < 0)
        return;
      const event = new CustomEvent("position-changed", {
        bubbles: false,
        cancelable: false,
        detail: { pos: this.currentPosition }
      });
      this.dispatchEvent(event);
    }
    onSelected() {
      if (this.currentPosition == Infinity || this.currentPosition < 0)
        return;
      const event = new CustomEvent("process-selected", {
        bubbles: false,
        cancelable: false,
        detail: { pos: this.currentPosition }
      });
      this.dispatchEvent(event);
    }
    scrollToPosition(newPos, up) {
      const scrollDown = () => {
        const offset = newPos - this.offset - this.visualItemsCount + 1;
        if (offset >= 0) {
          const elements = Array.from(this.tableBody.children);
          for (let i = 0; i < offset; i++) {
            const recycled = this.tableBody.firstElementChild;
            recycled.remove();
            recycled.classList.remove("isCurrent");
            this.renderRowItem(recycled, this.items[this.offset + this.visualItemsCount + 1 + i]);
            this.tableBody.appendChild(recycled);
          }
          this.offset += offset;
          return offset;
        }
        return 0;
      };
      const scrollUp = () => {
        const offset = newPos - this.offset;
        if (offset < 0) {
          const elements = Array.from(this.tableBody.children);
          if (newPos >= 0) {
            for (let i = 0; i < -offset; i++) {
              const recycled = this.tableBody.lastElementChild;
              recycled.remove();
              recycled.classList.remove("isCurrent");
              this.renderRowItem(recycled, this.items[this.offset - 1 - i]);
              this.tableBody.insertBefore(recycled, this.tableBody.firstElementChild);
            }
          }
          this.offset += offset;
          return offset;
        }
        return 0;
      };
      if (!up) {
        const res = scrollDown();
        if (res != 0)
          return res;
      } else {
        const res = scrollUp();
        if (res != 0)
          return res;
      }
      if (!up && this.currentPosition < this.offset)
        return scrollUp();
      else if (this.currentPosition > this.offset + this.visualItemsCount)
        return scrollDown();
      return 0;
    }
    checkCurrentItem(element, idx) {
      if (idx == this.currentPosition)
        element.classList.add("isCurrent");
      else
        element.classList.remove("isCurrent");
    }
    createItem(item, idx) {
      const tr = this.createRowItem();
      this.checkCurrentItem(tr, idx);
      this.renderRowItem(tr, item);
      return tr;
    }
  };
  customElements.define("virtual-table", VirtualTable);
})();
