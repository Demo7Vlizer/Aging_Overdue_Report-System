class AgingReportSystem {
    constructor() {
        this.transactionData = [];
        this.currentPasteTarget = null;
        this.agingData = null;
        
        this.initializeEventListeners();
        this.setDefaultAgingDate();
    }

    initializeEventListeners() {
        // Add row button
        document.getElementById('addRow').addEventListener('click', () => {
            this.addRow();
        });

        // Clear data button
        document.getElementById('clearData').addEventListener('click', () => {
            this.clearTable();
        });

        // Paste data button
        document.getElementById('pasteData').addEventListener('click', () => {
            this.openPasteModal();
        });

        document.getElementById('pasteMoreData').addEventListener('click', () => {
            this.openPasteMoreModal();
        });

        // Download data button
        document.getElementById('downloadData').addEventListener('click', () => {
            this.downloadTableData();
        });

        // Modal controls
        document.getElementById('processPasteBtn').addEventListener('click', () => {
            this.processPastedData();
        });
        
        document.getElementById('cancelPasteBtn').addEventListener('click', () => {
            this.closePasteModal();
        });

        // Modal close button
        document.querySelector('.close').addEventListener('click', () => {
            this.closePasteModal();
        });

        // Close modal when clicking outside
        window.addEventListener('click', (event) => {
            const modal = document.getElementById('pasteModal');
            if (event.target === modal) {
                this.closePasteModal();
            }
        });

        // Aging report buttons
        document.getElementById('generateAgingBtn').addEventListener('click', () => {
            this.generateAgingReport();
        });

        document.getElementById('exportAgingBtn').addEventListener('click', () => {
            this.exportAgingReport();
        });

        // Filter event listeners
        document.getElementById('searchFilter').addEventListener('input', (e) => {
            this.showSearchSuggestions(e.target.value);
            this.applyFilters();
        });

        document.getElementById('partyFilter').addEventListener('change', () => {
            this.applyFilters();
        });

        document.getElementById('statusFilter').addEventListener('change', () => {
            this.applyFilters();
        });

        document.getElementById('daysFilter').addEventListener('change', () => {
            this.applyFilters();
        });

        document.getElementById('minAmount').addEventListener('input', () => {
            this.applyFilters();
        });

        document.getElementById('maxAmount').addEventListener('input', () => {
            this.applyFilters();
        });

        document.getElementById('sortBy').addEventListener('change', () => {
            this.applyFilters();
        });

        document.getElementById('clearFilters').addEventListener('click', () => {
            this.clearFilters();
        });

        document.getElementById('exportFiltered').addEventListener('click', () => {
            this.exportFilteredData();
        });

        // Hide search suggestions when clicking outside
        document.addEventListener('click', (e) => {
            const searchContainer = document.querySelector('.search-container');
            if (searchContainer && !searchContainer.contains(e.target)) {
                this.hideSearchSuggestions();
            }
        });
    }

    setDefaultAgingDate() {
        const today = new Date();
        const formattedDate = today.toISOString().split('T')[0];
        document.getElementById('agingDate').value = formattedDate;
    }

    addRow() {
        const table = document.getElementById('transactionTable');
        const tbody = table.querySelector('tbody');
        const newRow = document.createElement('tr');
        const serialNo = tbody.children.length + 1;
        
        newRow.innerHTML = `
            <td class="serial-no">${serialNo}</td>
            <td><input type="text" placeholder="01/01/2024" class="date-input"></td>
            <td><input type="text" placeholder="REF001" class="ref-input"></td>
            <td><input type="text" placeholder="Party Name" class="party-input"></td>
            <td><input type="number" placeholder="50000" class="amount-input"></td>
            <td>
                <button class="delete-row-btn" onclick="deleteRow(this)">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        
        tbody.appendChild(newRow);
    }

    clearTable() {
        const table = document.getElementById('transactionTable');
        const tbody = table.querySelector('tbody');
        
        // Keep one empty row
        tbody.innerHTML = `
            <tr>
                <td class="serial-no">1</td>
                <td><input type="text" placeholder="01/01/2024" class="date-input"></td>
                <td><input type="text" placeholder="REF001" class="ref-input"></td>
                <td><input type="text" placeholder="Party Name" class="party-input"></td>
                <td><input type="number" placeholder="50000" class="amount-input"></td>
                <td>
                    <button class="delete-row-btn" onclick="deleteRow(this)">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }

    openPasteModal() {
        document.getElementById('pasteModal').style.display = 'block';
        document.getElementById('pasteTextarea').focus();
        // Reset modal to regular mode
        const modalHeader = document.querySelector('#pasteModal .modal-header h3');
        const processBtn = document.getElementById('processPasteBtn');
        if (modalHeader) modalHeader.textContent = 'Paste Data';
        if (processBtn) processBtn.textContent = 'Process Data';
        this.pasteMode = 'replace';
    }

    closePasteModal() {
        document.getElementById('pasteModal').style.display = 'none';
        document.getElementById('pasteTextarea').value = '';
    }

    openPasteMoreModal() {
        document.getElementById('pasteModal').style.display = 'block';
        document.getElementById('pasteTextarea').focus();
        // Change the modal title and button text for "Paste More" mode
        const modalHeader = document.querySelector('#pasteModal .modal-header h3');
        const processBtn = document.getElementById('processPasteBtn');
        if (modalHeader) modalHeader.textContent = 'Paste More Data';
        if (processBtn) processBtn.textContent = 'Add More Data';
        // Store the mode
        this.pasteMode = 'append';
    }

    processPastedData() {
        const textarea = document.getElementById('pasteTextarea');
        const data = textarea.value.trim();
        
        if (!data) {
            alert('Please paste some data first.');
            return;
        }

        // Check if this is "Paste More" mode or regular paste mode
        const isAppendMode = this.pasteMode === 'append';

        const rows = data.split('\n').filter(row => row.trim());
        const processedData = [];

        for (let row of rows) {
            // Split by tab, comma, or multiple spaces
            const columns = row.split(/[\t,]+|\s{2,}/).map(col => col.trim()).filter(col => col);
            
            if (columns.length >= 4) {
                const [date, refNo, partyName, amount] = columns;
                const parsedDate = this.parseDate(date);
                const parsedAmount = this.parseAmount(amount);
                
                if (parsedDate && parsedAmount !== null) {
                    // Validate that partyName doesn't look like a reference number
                    // and refNo doesn't look like a party name
                    let finalRefNo = refNo || '';
                    let finalPartyName = partyName || '';
                    
                    // If partyName looks like a reference number (contains / or numbers) and refNo looks like a party name
                    if (partyName && (partyName.includes('/') || /^\d+/.test(partyName)) && 
                        refNo && refNo.length > 10 && !refNo.includes('/')) {
                        // Swap them
                        finalRefNo = partyName;
                        finalPartyName = refNo;
                        console.log(`Swapped columns: Ref="${refNo}" Party="${partyName}" → Ref="${finalRefNo}" Party="${finalPartyName}"`);
                    }
                    
                    processedData.push({
                        date: parsedDate,
                        refNo: finalRefNo,
                        partyName: finalPartyName,
                        amount: parsedAmount
                    });
                    console.log(`Processed: ${date} | ${finalRefNo} | ${finalPartyName} → ${this.formatDate(parsedDate)} ₹${parsedAmount}`);
                } else {
                    console.log(`Skipping invalid row: Date="${date}" Ref="${refNo}" Party="${partyName}" Amount="${amount}"`);
                }
            } else if (columns.length >= 2) {
                // Fallback for old format (Date | Amount)
                const [date, amount] = columns;
                const parsedDate = this.parseDate(date);
                const parsedAmount = this.parseAmount(amount);
                
                if (parsedDate && parsedAmount !== null) {
                    processedData.push({
                        date: parsedDate,
                        refNo: '',
                        partyName: '',
                        amount: parsedAmount
                    });
                    console.log(`Processed (old format): ${date} → ${this.formatDate(parsedDate)} ₹${parsedAmount}`);
                } else {
                    console.log(`Skipping invalid row: Date="${date}" Amount="${amount}"`);
                }
            }
        }

        if (processedData.length === 0) {
            alert('No valid data found. Please check your format. Expected: Date | Ref. No. | Party Name | Amount');
            return;
        }

        if (isAppendMode) {
            // Append mode: add to existing data
            this.appendDataToTable(processedData);
        } else {
            // Regular mode: replace existing data
            this.populateTableWithData(processedData);
        }
        
        this.closePasteModal();
        
        // Reset modal to regular mode
        const modalHeader = document.querySelector('#pasteModal .modal-header h3');
        const processBtn = document.getElementById('processPasteBtn');
        if (modalHeader) modalHeader.textContent = 'Paste Data';
        if (processBtn) processBtn.textContent = 'Process Data';
        this.pasteMode = 'replace';
        
        // Show success message
        const modeText = isAppendMode ? 'added' : 'processed';
        alert(`Successfully ${modeText} ${processedData.length} transactions!`);
    }

    populateTableWithData(data) {
        const table = document.getElementById('transactionTable');
        const tbody = table.querySelector('tbody');
        
        // Clear existing rows
        tbody.innerHTML = '';
        
        // Add data rows
        for (let i = 0; i < data.length; i++) {
            const item = data[i];
            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="serial-no">${i + 1}</td>
                <td><input type="text" value="${this.formatDateForInput(item.date)}" class="date-input"></td>
                <td><input type="text" value="${item.refNo || ''}" class="ref-input"></td>
                <td><input type="text" value="${item.partyName || ''}" class="party-input"></td>
                <td><input type="number" value="${item.amount}" class="amount-input"></td>
                <td>
                    <button class="delete-row-btn" onclick="deleteRow(this)">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        }
        
        // Add one empty row at the end
        this.addRow();
    }

    appendDataToTable(data) {
        const table = document.getElementById('transactionTable');
        const tbody = table.querySelector('tbody');
        
        // Get current row count (excluding empty rows)
        const existingRows = Array.from(tbody.querySelectorAll('tr')).filter(row => {
            const inputs = row.querySelectorAll('input');
            return inputs.length > 0 && (inputs[0].value.trim() || inputs[3].value.trim());
        });
        
        const startIndex = existingRows.length;
        
        // Add new data rows
        for (let i = 0; i < data.length; i++) {
            const item = data[i];
            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="serial-no">${startIndex + i + 1}</td>
                <td><input type="text" value="${this.formatDateForInput(item.date)}" class="date-input"></td>
                <td><input type="text" value="${item.refNo || ''}" class="ref-input"></td>
                <td><input type="text" value="${item.partyName || ''}" class="party-input"></td>
                <td><input type="number" value="${item.amount}" class="amount-input"></td>
                <td>
                    <button class="delete-row-btn" onclick="deleteRow(this)">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        }
        
        // Renumber all rows to ensure proper serial numbers
        this.renumberRows();
        
        // Add one empty row at the end if not already present
        const lastRow = tbody.lastElementChild;
        if (lastRow && lastRow.querySelectorAll('input').length > 0) {
            this.addRow();
        }
    }

    renumberRows() {
        const table = document.getElementById('transactionTable');
        const tbody = table.querySelector('tbody');
        const rows = tbody.querySelectorAll('tr');
        
        rows.forEach((row, index) => {
            const serialCell = row.querySelector('.serial-no');
            if (serialCell) {
                serialCell.textContent = index + 1;
            }
        });
    }

    collectTableData() {
        const table = document.getElementById('transactionTable');
        const rows = table.querySelectorAll('tbody tr');
        const data = [];

        for (let row of rows) {
            const inputs = row.querySelectorAll('input');
            if (inputs.length === 0) continue;

            const dateInput = inputs[0];
            const refInput = inputs[1];
            const partyInput = inputs[2];
            const amountInput = inputs[3];

            // Skip empty rows
            if (!dateInput.value.trim() && !amountInput.value.trim()) {
                continue;
            }

            const date = this.parseDate(dateInput.value);
            const amount = this.parseAmount(amountInput.value);

            if (date && amount !== null) {
                data.push({
                    date: date,
                    refNo: refInput.value.trim(),
                    partyName: partyInput.value.trim(),
                    amount: amount
                });
            }
        }

        return data;
    }

    parseDate(dateString) {
        if (!dateString) return null;
        
        // Clean the date string
        const cleanDate = dateString.toString().trim();
        
        // Try DD-Mon-YY format (Excel format like "01-Apr-24")
        const excelFormat = cleanDate.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{2})$/);
        if (excelFormat) {
            const day = parseInt(excelFormat[1]);
            const monthName = excelFormat[2];
            const year = parseInt(excelFormat[3]);
            
            // Convert month name to number
            const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 
                              'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const month = monthNames.findIndex(m => m.toLowerCase() === monthName.toLowerCase());
            
            if (month !== -1) {
                // Convert 2-digit year to 4-digit year
                const fullYear = year < 50 ? 2000 + year : 1900 + year;
                const date = new Date(fullYear, month, day);
                
                // Validate the date
                if (date.getDate() === day && date.getMonth() === month && date.getFullYear() === fullYear) {
                    return date;
                }
            }
        }
        
        // Try DD-MM-YYYY format (like "24-04-2024")
        const dashFormat = cleanDate.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
        if (dashFormat) {
            const day = parseInt(dashFormat[1]);
            const month = parseInt(dashFormat[2]) - 1; // Month is 0-indexed
            const year = parseInt(dashFormat[3]);
            
            // Validate the date
            if (day >= 1 && day <= 31 && month >= 0 && month <= 11 && year >= 1900 && year <= 2100) {
                const date = new Date(year, month, day);
                if (date.getDate() === day && date.getMonth() === month && date.getFullYear() === year) {
                    return date;
                }
            }
        }
        
        // Try DD/MM/YYYY format (most common in India)
        const parts = cleanDate.split(/[\/\-\.\s]/).filter(part => part.trim());
        if (parts.length === 3) {
            const day = parseInt(parts[0]);
            const month = parseInt(parts[1]) - 1; // Month is 0-indexed
            const year = parseInt(parts[2]);
            
            // Validate the date
            if (day >= 1 && day <= 31 && month >= 0 && month <= 11 && year >= 1900 && year <= 2100) {
                const date = new Date(year, month, day);
                // Check if the date is valid (handles cases like 31/02/2024)
                if (date.getDate() === day && date.getMonth() === month && date.getFullYear() === year) {
                    return date;
                }
            }
        }
        
        // Try MM/DD/YYYY format as fallback
        if (parts.length === 3) {
            const month = parseInt(parts[0]) - 1;
            const day = parseInt(parts[1]);
            const year = parseInt(parts[2]);
            
            // Validate the date
            if (day >= 1 && day <= 31 && month >= 0 && month <= 11 && year >= 1900 && year <= 2100) {
                const date = new Date(year, month, day);
                if (date.getDate() === day && date.getMonth() === month && date.getFullYear() === year) {
                    return date;
                }
            }
        }
        
        // Try standard Date constructor as last resort
        const date = new Date(cleanDate);
        if (!isNaN(date.getTime())) return date;
        
        return null;
    }

    parseAmount(amountString) {
        if (!amountString) return null;
        
        // Remove currency symbols and commas
        const cleanAmount = amountString.toString().replace(/[^\d\.\-]/g, '');
        const amount = parseFloat(cleanAmount);
        
        return isNaN(amount) ? null : amount;
    }

    formatDateForInput(date) {
        if (!date) return '';
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    }

    formatDate(date) {
        return date.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    }

    formatAmount(amount) {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR'
        }).format(amount);
    }

    downloadTableData() {
        const table = document.getElementById('transactionTable');
        const rows = table.querySelectorAll('tbody tr');
        const data = [];

        // Add header
        data.push(['S.No.', 'Date', 'Ref. No.', 'Party Name', 'Amount']);

        // Add data rows
        rows.forEach((row, index) => {
            const inputs = row.querySelectorAll('input');
            if (inputs.length >= 4) {
                const dateInput = inputs[0];
                const refInput = inputs[1];
                const partyInput = inputs[2];
                const amountInput = inputs[3];
                
                // Skip empty rows
                if (dateInput.value.trim() && amountInput.value.trim()) {
                    data.push([
                        index + 1,
                        dateInput.value, 
                        refInput.value.trim(), 
                        partyInput.value.trim(), 
                        parseFloat(amountInput.value) || 0
                    ]);
                }
            }
        });

        if (data.length <= 1) {
            alert('No data to download. Please enter some data first.');
            return;
        }

        // Create workbook
        const workbook = XLSX.utils.book_new();
        const worksheet = XLSX.utils.aoa_to_sheet(data);
        
        // Set column widths
        worksheet['!cols'] = [
            { width: 8 },  // S.No. column
            { width: 15 }, // Date column
            { width: 20 }, // Ref. No. column
            { width: 30 }, // Party Name column
            { width: 15 }  // Amount column
        ];

        XLSX.utils.book_append_sheet(workbook, worksheet, 'Transaction Data');
        
        // Download the file
        XLSX.writeFile(workbook, `Transaction_Data_${new Date().toISOString().split('T')[0]}.xlsx`);
    }

    generateAgingReport() {
        const agingDate = new Date(document.getElementById('agingDate').value);
        const period1 = parseInt(document.getElementById('agingPeriod1').value) || 30;
        const period2 = parseInt(document.getElementById('agingPeriod2').value) || 60;
        const period3 = parseInt(document.getElementById('agingPeriod3').value) || 90;
        const period4 = parseInt(document.getElementById('agingPeriod4').value) || 120;

        if (isNaN(agingDate.getTime())) {
            alert('Please select a valid aging date.');
            return;
        }

        // Collect all transactions for aging analysis
        this.transactionData = this.collectTableData();
        
        if (this.transactionData.length === 0) {
            alert('Please enter some transaction data first.');
            return;
        }

        // Calculate aging for each transaction
        const agingData = this.transactionData.map(transaction => {
            const daysOutstanding = Math.floor((agingDate.getTime() - transaction.date.getTime()) / (1000 * 60 * 60 * 24));
            let agingBucket = '';
            let status = '';

            if (daysOutstanding <= 0) {
                agingBucket = 'Current (0-30 days)';
                status = 'Current';
            } else if (daysOutstanding <= period1) {
                agingBucket = `Current (0-${period1} days)`;
                status = 'Current';
            } else if (daysOutstanding <= period2) {
                agingBucket = `${period1 + 1}-${period2} days`;
                status = 'Overdue';
            } else if (daysOutstanding <= period3) {
                agingBucket = `${period2 + 1}-${period3} days`;
                status = 'Overdue';
            } else if (daysOutstanding <= period4) {
                agingBucket = `${period3 + 1}-${period4} days`;
                status = 'Overdue';
            } else {
                agingBucket = `Over ${period4} days`;
                status = 'Critical';
            }

            return {
                ...transaction,
                daysOutstanding: Math.max(0, daysOutstanding),
                agingBucket,
                status
            };
        });

        // Calculate summary statistics
        const totalOutstanding = agingData.reduce((sum, item) => sum + item.amount, 0);
        const overdueAmount = agingData.filter(item => item.daysOutstanding > period1).reduce((sum, item) => sum + item.amount, 0);
        const totalParties = new Set(agingData.map(item => item.partyName).filter(name => name)).size;
        const avgDaysOutstanding = agingData.length > 0 ? Math.round(agingData.reduce((sum, item) => sum + item.daysOutstanding, 0) / agingData.length) : 0;

        // Calculate bucket totals
        const bucket1 = agingData.filter(item => item.daysOutstanding <= period1).reduce((sum, item) => sum + item.amount, 0);
        const bucket2 = agingData.filter(item => item.daysOutstanding > period1 && item.daysOutstanding <= period2).reduce((sum, item) => sum + item.amount, 0);
        const bucket3 = agingData.filter(item => item.daysOutstanding > period2 && item.daysOutstanding <= period3).reduce((sum, item) => sum + item.amount, 0);
        const bucket4 = agingData.filter(item => item.daysOutstanding > period3 && item.daysOutstanding <= period4).reduce((sum, item) => sum + item.amount, 0);
        const bucket5 = agingData.filter(item => item.daysOutstanding > period4).reduce((sum, item) => sum + item.amount, 0);

        const bucket1Count = new Set(agingData.filter(item => item.daysOutstanding <= period1).map(item => item.partyName).filter(name => name)).size;
        const bucket2Count = new Set(agingData.filter(item => item.daysOutstanding > period1 && item.daysOutstanding <= period2).map(item => item.partyName).filter(name => name)).size;
        const bucket3Count = new Set(agingData.filter(item => item.daysOutstanding > period2 && item.daysOutstanding <= period3).map(item => item.partyName).filter(name => name)).size;
        const bucket4Count = new Set(agingData.filter(item => item.daysOutstanding > period3 && item.daysOutstanding <= period4).map(item => item.partyName).filter(name => name)).size;
        const bucket5Count = new Set(agingData.filter(item => item.daysOutstanding > period4).map(item => item.partyName).filter(name => name)).size;

        // Update summary display
        document.getElementById('totalOutstanding').textContent = this.formatAmount(totalOutstanding);
        document.getElementById('overdueAmount').textContent = this.formatAmount(overdueAmount);
        document.getElementById('totalParties').textContent = totalParties;
        document.getElementById('avgDaysOutstanding').textContent = avgDaysOutstanding;

        // Update bucket displays
        document.getElementById('bucket1').textContent = this.formatAmount(bucket1);
        document.getElementById('bucket1Count').textContent = `${bucket1Count} parties`;
        document.getElementById('bucket2').textContent = this.formatAmount(bucket2);
        document.getElementById('bucket2Count').textContent = `${bucket2Count} parties`;
        document.getElementById('bucket3').textContent = this.formatAmount(bucket3);
        document.getElementById('bucket3Count').textContent = `${bucket3Count} parties`;
        document.getElementById('bucket4').textContent = this.formatAmount(bucket4);
        document.getElementById('bucket4Count').textContent = `${bucket4Count} parties`;
        document.getElementById('bucket5').textContent = this.formatAmount(bucket5);
        document.getElementById('bucket5Count').textContent = `${bucket5Count} parties`;

        // Display detailed aging table
        this.displayAgingTable(agingData);

        // Show results
        document.querySelector('.aging-results').classList.add('show');

        // Store aging data for export
        this.agingData = agingData;
        
        // Populate party filter dropdown
        this.populatePartyFilter();
        
        // Apply initial filters
        this.applyFilters();
    }

    populatePartyFilter() {
        const partyFilter = document.getElementById('partyFilter');
        const parties = [...new Set(this.agingData.map(item => item.partyName).filter(name => name))].sort();
        
        // Clear existing options except "All Parties"
        partyFilter.innerHTML = '<option value="">All Parties</option>';
        
        parties.forEach(party => {
            const option = document.createElement('option');
            option.value = party;
            option.textContent = party;
            partyFilter.appendChild(option);
        });
    }

    applyFilters() {
        if (!this.agingData) return;

        const searchTerm = document.getElementById('searchFilter').value.toLowerCase();
        const selectedParty = document.getElementById('partyFilter').value;
        const selectedStatus = document.getElementById('statusFilter').value;
        const selectedDays = document.getElementById('daysFilter').value;
        const minAmount = parseFloat(document.getElementById('minAmount').value) || 0;
        const maxAmount = parseFloat(document.getElementById('maxAmount').value) || Infinity;
        const sortBy = document.getElementById('sortBy').value;

        // Filter the data
        let filteredData = this.agingData.filter(item => {
            // Search filter
            const searchMatch = !searchTerm || 
                item.partyName.toLowerCase().includes(searchTerm) ||
                item.refNo.toLowerCase().includes(searchTerm) ||
                item.amount.toString().includes(searchTerm);

            // Party filter
            const partyMatch = !selectedParty || item.partyName === selectedParty;

            // Status filter
            const statusMatch = !selectedStatus || item.status === selectedStatus;

            // Days filter
            let daysMatch = true;
            if (selectedDays) {
                const days = item.daysOutstanding;
                switch (selectedDays) {
                    case '0-30':
                        daysMatch = days >= 0 && days <= 30;
                        break;
                    case '31-60':
                        daysMatch = days >= 31 && days <= 60;
                        break;
                    case '61-90':
                        daysMatch = days >= 61 && days <= 90;
                        break;
                    case '91-120':
                        daysMatch = days >= 91 && days <= 120;
                        break;
                    case '120+':
                        daysMatch = days > 120;
                        break;
                }
            }

            // Amount filter
            const amountMatch = item.amount >= minAmount && item.amount <= maxAmount;

            return searchMatch && partyMatch && statusMatch && daysMatch && amountMatch;
        });

        // Sort the filtered data
        filteredData = this.sortData(filteredData, sortBy);

        // Display filtered results
        this.displayFilteredAgingTable(filteredData);
        
        // Update results counter
        this.updateFilterResults(filteredData.length);
    }

    sortData(data, sortBy) {
        return data.sort((a, b) => {
            switch (sortBy) {
                case 'days-desc':
                    return b.daysOutstanding - a.daysOutstanding;
                case 'days-asc':
                    return a.daysOutstanding - b.daysOutstanding;
                case 'amount-desc':
                    return b.amount - a.amount;
                case 'amount-asc':
                    return a.amount - b.amount;
                case 'party':
                    return (a.partyName || '').localeCompare(b.partyName || '');
                case 'date':
                    return new Date(a.date) - new Date(b.date);
                default:
                    return 0;
            }
        });
    }

    displayFilteredAgingTable(filteredData) {
        const tbody = document.querySelector('#agingTable tbody');
        tbody.innerHTML = '';

        if (filteredData.length === 0) {
            const noDataRow = document.createElement('tr');
            noDataRow.innerHTML = `
                <td colspan="7" style="text-align: center; padding: 40px; color: #666; font-style: italic;">
                    No transactions found matching the current filters.
                </td>
            `;
            tbody.appendChild(noDataRow);
            return;
        }

        // Group by party for display
        const partyGroups = {};
        filteredData.forEach(item => {
            const partyName = item.partyName || 'Unknown';
            if (!partyGroups[partyName]) {
                partyGroups[partyName] = [];
            }
            partyGroups[partyName].push(item);
        });

        // Display filtered results
        Object.entries(partyGroups).forEach(([partyName, transactions]) => {
            // Add party header row
            const partyTotal = transactions.reduce((sum, t) => sum + t.amount, 0);
            const partyRow = document.createElement('tr');
            partyRow.className = 'party-header-row';
            partyRow.innerHTML = `
                <td colspan="7" class="party-header">
                    <div class="party-summary">
                        <span class="party-name">${partyName}</span>
                        <span class="party-total">Total: ${this.formatAmount(partyTotal)}</span>
                        <span class="party-count">(${transactions.length} transactions)</span>
                    </div>
                </td>
            `;
            tbody.appendChild(partyRow);

            // Add individual transaction rows
            transactions.forEach((item, index) => {
                const row = document.createElement('tr');
                const statusClass = item.status === 'Critical' ? 'status-critical' : 
                                  item.status === 'Overdue' ? 'status-overdue' : 'status-current';
                
                const tooltipContent = `
                    <strong>📋 Transaction Details</strong><br>
                    🏢 Party: ${item.partyName || 'Unknown'}<br>
                    📄 Reference: ${item.refNo || 'N/A'}<br>
                    📅 Due Date: ${this.formatDate(item.date)}<br>
                    ⏰ Days Outstanding: ${item.daysOutstanding}<br>
                    💰 Amount: ${this.formatAmount(item.amount)}<br>
                    🏷️ Status: ${item.status}<br>
                    📊 Aging Bucket: ${item.agingBucket}
                `;
                
                row.innerHTML = `
                    <td class="transaction-party">${item.partyName || 'Unknown'}</td>
                    <td class="transaction-ref">${item.refNo || ''}</td>
                    <td class="transaction-date">${this.formatDate(item.date)}</td>
                    <td class="transaction-days">${item.daysOutstanding}</td>
                    <td class="transaction-amount">${this.formatAmount(item.amount)}</td>
                    <td class="transaction-bucket">${item.agingBucket}</td>
                    <td class="${statusClass} transaction-status">${item.status}</td>
                `;
                
                row.className = 'transaction-row';
                row.setAttribute('data-party', item.partyName || 'Unknown');
                row.setAttribute('data-amount', item.amount);
                row.setAttribute('data-days', item.daysOutstanding);
                row.setAttribute('data-status', item.status);
                
                // Create HTML tooltip
                const tooltip = document.createElement('div');
                tooltip.className = 'transaction-tooltip';
                tooltip.innerHTML = tooltipContent;
                tooltip.style.display = 'none';
                document.body.appendChild(tooltip);
                
                // Add hover events
                row.addEventListener('mouseenter', (e) => {
                    tooltip.style.display = 'block';
                    this.positionTooltip(tooltip, e);
                });
                
                row.addEventListener('mouseleave', () => {
                    tooltip.style.display = 'none';
                });
                
                row.addEventListener('mousemove', (e) => {
                    this.positionTooltip(tooltip, e);
                });
                
                row.addEventListener('click', () => {
                    this.showTransactionDetails(item);
                });
                
                tbody.appendChild(row);
            });
        });
    }

    updateFilterResults(count) {
        // Remove existing results counter
        const existingCounter = document.querySelector('.filter-results');
        if (existingCounter) {
            existingCounter.remove();
        }

        // Add new results counter
        const filtersContainer = document.querySelector('.aging-filters');
        const counter = document.createElement('div');
        counter.className = 'filter-results';
        counter.textContent = `Showing ${count} transaction${count !== 1 ? 's' : ''} out of ${this.agingData.length} total`;
        filtersContainer.appendChild(counter);
    }

    clearFilters() {
        document.getElementById('searchFilter').value = '';
        document.getElementById('partyFilter').value = '';
        document.getElementById('statusFilter').value = '';
        document.getElementById('daysFilter').value = '';
        document.getElementById('minAmount').value = '';
        document.getElementById('maxAmount').value = '';
        document.getElementById('sortBy').value = 'days-desc';
        
        this.applyFilters();
    }

    showSearchSuggestions(searchTerm) {
        if (!this.agingData || !searchTerm.trim()) {
            this.hideSearchSuggestions();
            return;
        }

        const suggestions = [];
        const term = searchTerm.toLowerCase();

        // Collect unique suggestions from aging data
        this.agingData.forEach(item => {
            // Party name suggestions
            if (item.partyName && item.partyName.toLowerCase().includes(term)) {
                suggestions.push({
                    type: 'Party',
                    text: item.partyName,
                    details: `${this.formatAmount(item.amount)} • ${item.daysOutstanding} days`,
                    value: item.partyName
                });
            }

            // Reference number suggestions
            if (item.refNo && item.refNo.toLowerCase().includes(term)) {
                suggestions.push({
                    type: 'Ref',
                    text: item.refNo,
                    details: `${item.partyName} • ${this.formatAmount(item.amount)}`,
                    value: item.refNo
                });
            }

            // Amount suggestions
            if (item.amount.toString().includes(term)) {
                suggestions.push({
                    type: 'Amount',
                    text: this.formatAmount(item.amount),
                    details: `${item.partyName} • ${item.refNo}`,
                    value: item.amount.toString()
                });
            }
        });

        // Remove duplicates and limit to 10 suggestions
        const uniqueSuggestions = suggestions.filter((suggestion, index, self) => 
            index === self.findIndex(s => s.text === suggestion.text && s.type === suggestion.type)
        ).slice(0, 10);

        this.displaySearchSuggestions(uniqueSuggestions);
    }

    displaySearchSuggestions(suggestions) {
        const suggestionsContainer = document.getElementById('searchSuggestions');
        
        if (suggestions.length === 0) {
            this.hideSearchSuggestions();
            return;
        }

        suggestionsContainer.innerHTML = '';
        suggestionsContainer.style.display = 'block';

        suggestions.forEach((suggestion, index) => {
            const item = document.createElement('div');
            item.className = 'search-suggestion-item';
            item.innerHTML = `
                <span class="search-suggestion-type">${suggestion.type}</span>
                <div>
                    <div class="search-suggestion-text">${suggestion.text}</div>
                    <div class="search-suggestion-details">${suggestion.details}</div>
                </div>
            `;

            item.addEventListener('click', () => {
                document.getElementById('searchFilter').value = suggestion.value;
                this.hideSearchSuggestions();
                this.applyFilters();
            });

            item.addEventListener('mouseenter', () => {
                document.querySelectorAll('.search-suggestion-item').forEach(el => el.classList.remove('selected'));
                item.classList.add('selected');
            });

            suggestionsContainer.appendChild(item);
        });

        // Add keyboard navigation
        this.setupSearchKeyboardNavigation(suggestions);
    }

    setupSearchKeyboardNavigation(suggestions) {
        const searchInput = document.getElementById('searchFilter');
        const suggestionsContainer = document.getElementById('searchSuggestions');
        let selectedIndex = -1;

        const handleKeyDown = (e) => {
            const items = suggestionsContainer.querySelectorAll('.search-suggestion-item');
            
            switch(e.key) {
                case 'ArrowDown':
                    e.preventDefault();
                    selectedIndex = Math.min(selectedIndex + 1, items.length - 1);
                    this.updateSelectedSuggestion(items, selectedIndex);
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    selectedIndex = Math.max(selectedIndex - 1, -1);
                    this.updateSelectedSuggestion(items, selectedIndex);
                    break;
                case 'Enter':
                    e.preventDefault();
                    if (selectedIndex >= 0 && items[selectedIndex]) {
                        items[selectedIndex].click();
                    }
                    break;
                case 'Escape':
                    this.hideSearchSuggestions();
                    searchInput.blur();
                    break;
            }
        };

        searchInput.addEventListener('keydown', handleKeyDown);
        
        // Remove event listener when suggestions are hidden
        const originalHideSuggestions = this.hideSearchSuggestions;
        this.hideSearchSuggestions = () => {
            originalHideSuggestions.call(this);
            searchInput.removeEventListener('keydown', handleKeyDown);
        };
    }

    updateSelectedSuggestion(items, selectedIndex) {
        items.forEach((item, index) => {
            item.classList.toggle('selected', index === selectedIndex);
        });
    }

    hideSearchSuggestions() {
        const suggestionsContainer = document.getElementById('searchSuggestions');
        suggestionsContainer.style.display = 'none';
        suggestionsContainer.innerHTML = '';
    }

    positionTooltip(tooltip, event) {
        const rect = event.target.getBoundingClientRect();
        const tooltipRect = tooltip.getBoundingClientRect();
        
        // Position above the row
        let left = rect.left + (rect.width / 2) - (tooltipRect.width / 2);
        let top = rect.top - tooltipRect.height - 10;
        
        // Ensure tooltip stays within viewport
        if (left < 10) left = 10;
        if (left + tooltipRect.width > window.innerWidth - 10) {
            left = window.innerWidth - tooltipRect.width - 10;
        }
        if (top < 10) {
            // Position below if not enough space above
            top = rect.bottom + 10;
        }
        
        tooltip.style.left = left + 'px';
        tooltip.style.top = top + 'px';
    }

    exportFilteredData() {
        if (!this.agingData) {
            alert('Please generate an aging report first.');
            return;
        }

        // Get current filtered data
        const searchTerm = document.getElementById('searchFilter').value.toLowerCase();
        const selectedParty = document.getElementById('partyFilter').value;
        const selectedStatus = document.getElementById('statusFilter').value;
        const selectedDays = document.getElementById('daysFilter').value;
        const minAmount = parseFloat(document.getElementById('minAmount').value) || 0;
        const maxAmount = parseFloat(document.getElementById('maxAmount').value) || Infinity;
        const sortBy = document.getElementById('sortBy').value;

        // Apply same filters as display
        let filteredData = this.agingData.filter(item => {
            const searchMatch = !searchTerm || 
                item.partyName.toLowerCase().includes(searchTerm) ||
                item.refNo.toLowerCase().includes(searchTerm) ||
                item.amount.toString().includes(searchTerm);
            const partyMatch = !selectedParty || item.partyName === selectedParty;
            const statusMatch = !selectedStatus || item.status === selectedStatus;
            
            let daysMatch = true;
            if (selectedDays) {
                const days = item.daysOutstanding;
                switch (selectedDays) {
                    case '0-30': daysMatch = days >= 0 && days <= 30; break;
                    case '31-60': daysMatch = days >= 31 && days <= 60; break;
                    case '61-90': daysMatch = days >= 61 && days <= 90; break;
                    case '91-120': daysMatch = days >= 91 && days <= 120; break;
                    case '120+': daysMatch = days > 120; break;
                }
            }
            
            const amountMatch = item.amount >= minAmount && item.amount <= maxAmount;
            return searchMatch && partyMatch && statusMatch && daysMatch && amountMatch;
        });

        filteredData = this.sortData(filteredData, sortBy);

        if (filteredData.length === 0) {
            alert('No data to export. Please adjust your filters.');
            return;
        }

        const workbook = XLSX.utils.book_new();
        
        // Export filtered data
        const exportData = filteredData.map(item => ({
            'Party Name': item.partyName || 'Unknown',
            'Ref. No.': item.refNo || '',
            'Due Date': this.formatDate(item.date),
            'Days Outstanding': item.daysOutstanding,
            'Amount': item.amount,
            'Aging Bucket': item.agingBucket,
            'Status': item.status
        }));
        
        const sheet = XLSX.utils.json_to_sheet(exportData);
        XLSX.utils.book_append_sheet(workbook, sheet, 'Filtered Aging Data');

        // Download the file
        XLSX.writeFile(workbook, `Filtered_Aging_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
    }

    displayAgingTable(agingData) {
        const tbody = document.querySelector('#agingTable tbody');
        tbody.innerHTML = '';

        // Sort by days outstanding (descending)
        const sortedData = agingData.sort((a, b) => b.daysOutstanding - a.daysOutstanding);

        // Group by party for summary, but show all individual transactions
        const partyGroups = {};
        sortedData.forEach(item => {
            const partyName = item.partyName || 'Unknown';
            if (!partyGroups[partyName]) {
                partyGroups[partyName] = [];
            }
            partyGroups[partyName].push(item);
        });

        // Display all individual transactions with party grouping visual cues
        let rowIndex = 0;
        Object.entries(partyGroups).forEach(([partyName, transactions]) => {
            // Add party header row
            const partyTotal = transactions.reduce((sum, t) => sum + t.amount, 0);
            const partyRow = document.createElement('tr');
            partyRow.className = 'party-header-row';
            partyRow.innerHTML = `
                <td colspan="7" class="party-header">
                    <div class="party-summary">
                        <span class="party-name">${partyName}</span>
                        <span class="party-total">Total: ${this.formatAmount(partyTotal)}</span>
                        <span class="party-count">(${transactions.length} transactions)</span>
                    </div>
                </td>
            `;
            tbody.appendChild(partyRow);

            // Add individual transaction rows
            transactions.forEach((item, index) => {
                const row = document.createElement('tr');
                const statusClass = item.status === 'Critical' ? 'status-critical' : 
                                  item.status === 'Overdue' ? 'status-overdue' : 'status-current';
                
                // Add hover tooltip with detailed information
                const tooltipContent = `
                    <strong>📋 Transaction Details</strong><br>
                    🏢 Party: ${item.partyName || 'Unknown'}<br>
                    📄 Reference: ${item.refNo || 'N/A'}<br>
                    📅 Due Date: ${this.formatDate(item.date)}<br>
                    ⏰ Days Outstanding: ${item.daysOutstanding}<br>
                    💰 Amount: ${this.formatAmount(item.amount)}<br>
                    🏷️ Status: ${item.status}<br>
                    📊 Aging Bucket: ${item.agingBucket}
                `;
                
                row.innerHTML = `
                    <td class="transaction-party">${item.partyName || 'Unknown'}</td>
                    <td class="transaction-ref">${item.refNo || ''}</td>
                    <td class="transaction-date">${this.formatDate(item.date)}</td>
                    <td class="transaction-days">${item.daysOutstanding}</td>
                    <td class="transaction-amount">${this.formatAmount(item.amount)}</td>
                    <td class="transaction-bucket">${item.agingBucket}</td>
                    <td class="${statusClass} transaction-status">${item.status}</td>
                `;
                
                // Add hover and click functionality
                row.className = 'transaction-row';
                row.setAttribute('data-party', item.partyName || 'Unknown');
                row.setAttribute('data-amount', item.amount);
                row.setAttribute('data-days', item.daysOutstanding);
                row.setAttribute('data-status', item.status);
                
                // Create HTML tooltip
                const tooltip = document.createElement('div');
                tooltip.className = 'transaction-tooltip';
                tooltip.innerHTML = tooltipContent;
                tooltip.style.display = 'none';
                document.body.appendChild(tooltip);
                
                // Add hover events
                row.addEventListener('mouseenter', (e) => {
                    tooltip.style.display = 'block';
                    this.positionTooltip(tooltip, e);
                });
                
                row.addEventListener('mouseleave', () => {
                    tooltip.style.display = 'none';
                });
                
                row.addEventListener('mousemove', (e) => {
                    this.positionTooltip(tooltip, e);
                });
                
                // Add click event for detailed view
                row.addEventListener('click', () => {
                    this.showTransactionDetails(item);
                });
                
                tbody.appendChild(row);
                rowIndex++;
            });
        });
    }

    showTransactionDetails(transaction) {
        // Create modal for transaction details
        const modal = document.createElement('div');
        modal.className = 'transaction-modal';
        modal.innerHTML = `
            <div class="transaction-modal-content">
                <div class="transaction-modal-header">
                    <h3>Transaction Details</h3>
                    <span class="close-transaction-modal">&times;</span>
                </div>
                <div class="transaction-modal-body">
                    <div class="transaction-detail-grid">
                        <div class="detail-item">
                            <label>Party Name:</label>
                            <span>${transaction.partyName || 'Unknown'}</span>
                        </div>
                        <div class="detail-item">
                            <label>Reference Number:</label>
                            <span>${transaction.refNo || 'N/A'}</span>
                        </div>
                        <div class="detail-item">
                            <label>Due Date:</label>
                            <span>${this.formatDate(transaction.date)}</span>
                        </div>
                        <div class="detail-item">
                            <label>Days Outstanding:</label>
                            <span class="${transaction.daysOutstanding > 120 ? 'status-critical' : transaction.daysOutstanding > 30 ? 'status-overdue' : 'status-current'}">${transaction.daysOutstanding} days</span>
                        </div>
                        <div class="detail-item">
                            <label>Amount:</label>
                            <span class="amount-highlight">${this.formatAmount(transaction.amount)}</span>
                        </div>
                        <div class="detail-item">
                            <label>Aging Bucket:</label>
                            <span>${transaction.agingBucket}</span>
                        </div>
                        <div class="detail-item">
                            <label>Status:</label>
                            <span class="${transaction.status === 'Critical' ? 'status-critical' : transaction.status === 'Overdue' ? 'status-overdue' : 'status-current'}">${transaction.status}</span>
                        </div>
                    </div>
                    <div class="transaction-actions">
                        <button class="action-btn primary" onclick="window.print()">
                            <i class="fas fa-print"></i> Print Details
                        </button>
                        <button class="action-btn secondary" onclick="this.closest('.transaction-modal').remove()">
                            <i class="fas fa-times"></i> Close
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Close modal functionality
        modal.querySelector('.close-transaction-modal').addEventListener('click', () => {
            modal.remove();
        });
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }

    exportAgingReport() {
        if (!this.agingData) {
            alert('Please generate an aging report first.');
            return;
        }

        const workbook = XLSX.utils.book_new();
        
        // Export detailed aging data
        const agingData = this.agingData.map(item => ({
            'Party Name': item.partyName || 'Unknown',
            'Ref. No.': item.refNo || '',
            'Due Date': this.formatDate(item.date),
            'Days Outstanding': item.daysOutstanding,
            'Amount': item.amount,
            'Aging Bucket': item.agingBucket,
            'Status': item.status
        }));
        
        if (agingData.length > 0) {
            const agingSheet = XLSX.utils.json_to_sheet(agingData);
            XLSX.utils.book_append_sheet(workbook, agingSheet, 'Aging Details');
        }

        // Export summary
        const summaryData = [{
            'Total Outstanding': this.agingData.reduce((sum, item) => sum + item.amount, 0),
            'Overdue Amount': this.agingData.filter(item => item.status !== 'Current').reduce((sum, item) => sum + item.amount, 0),
            'Total Parties': new Set(this.agingData.map(item => item.partyName).filter(name => name)).size,
            'Average Days Outstanding': Math.round(this.agingData.reduce((sum, item) => sum + item.daysOutstanding, 0) / this.agingData.length)
        }];
        
        const summarySheet = XLSX.utils.json_to_sheet(summaryData);
        XLSX.utils.book_append_sheet(workbook, summarySheet, 'Aging Summary');

        // Download the file
        XLSX.writeFile(workbook, `Aging_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
    }
}

// Global function for delete row button
function deleteRow(button) {
    const row = button.closest('tr');
    const tbody = row.parentElement;
    
    // Don't delete if it's the last row
    if (tbody.children.length > 1) {
        row.remove();
        
        // Renumber the serial numbers
        const rows = tbody.querySelectorAll('tr');
        rows.forEach((row, index) => {
            const serialCell = row.querySelector('.serial-no');
            if (serialCell) {
                serialCell.textContent = index + 1;
            }
        });
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    new AgingReportSystem();
}); 