document.addEventListener("DOMContentLoaded", function() {

    const board = document.getElementById("gameBoard");
    const turnIndicator = document.getElementById("turnIndicator");
    const resetButton = document.getElementById("resetButton");

    let currentPlayer = 1;
    // start the game with 4 pieces in each pit and 0 in the stores
    let gameState = [0,4,4,4,4,4,4, 0,4,4,4,4,4,4];
    // let gameState = [0,1,0,0,0,0,0, 0,0,0,0,0,1,0];
    // flag for new moves / resseting the game
    let turnId = 0;
    
    // pit traversal order for stones  
    const clockwise = [0, 8, 9, 10, 11, 12, 13, 7, 6, 5, 4, 3, 2, 1];
    // for capture rule stone collection of opposite pit 
    const oppositePits = { 8:1, 9:2, 10:3, 11:4, 12:5, 13:6, 1:8, 2:9, 3:10, 4:11, 5:12, 6:13};

    // player's pits  
    const p1Pits = [8,9,10,11,12,13];
    const p2Pits = [1,2,3,4,5,6];

    //player's store pits 
    const p1Store = 7;
    const p2Store = 0;

    function createBoard() {
        // clear the board before re-rendering
        board.innerHTML = "";

        // create 12 pits and 2 stores
        for (let i = 0; i < 14; i++) {
            const pit = document.createElement("div");
            pit.dataset.index = i;

            // players storing pits 
            if (i === p2Store || i === p1Store) {
                pit.classList.add("store");
            }
            else{
                pit.classList.add("pit");                  
                pit.addEventListener("click", handleClick);

                // style for selecting pits 
                const p1SelectablePits = currentPlayer === 1 && p1Pits.includes(i) && gameState[i] > 0;
                const p2SelectablePits = currentPlayer === 2 && p2Pits.includes(i) && gameState[i] > 0;
                if (p1SelectablePits || p2SelectablePits) {
                    pit.classList.add("selectable");
                }
            }
            pit.textContent = gameState[i];
            board.appendChild(pit);
        } 
    }

    function getNextIndex(index) {
        // get curr index + 1 in the clockwise order, wrap around using modulo
        const curr = clockwise.indexOf(index);
        return clockwise[(curr + 1) % clockwise.length];
    }
    
    async function handleClick(event) {
        const index = parseInt(event.target.dataset.index);

        // prevent clicking on stores
        if (index === p1Store || index === p2Store) return;
        // only allow moves on pits that have stones
        if (gameState[index] == 0) return;

        // prevent clicking on opponent's pits
        const isP1Pit = p1Pits.includes(index);
        if (currentPlayer === 1 && !isP1Pit) return;
        const isP2Pit = p2Pits.includes(index);
        if (currentPlayer === 2 && !isP2Pit) return;

        // unique indicator for this turn 
        const currTurnId = ++turnId;
        // prevent clicks during distribution
        board.style.pointerEvents = "none"; 
        // distribute stones and check for game end conditions
        const extraTurn = await distributeStones(index, currTurnId);

        if (turnId !== currTurnId) {
            return; // a new turn has started, ignore this one
        }
        if (checkGameEnd()) {
            return; // game ended, no need to switch players
        }

        // switch players if there is no extra turn 
        if (!extraTurn) {
            currentPlayer = currentPlayer === 1 ? 2 : 1;
        }

        // switch players turn
        board.classList.remove('player1', 'player2'); // remove previous player class
        board.classList.add(`player${currentPlayer}`); // add player class for styling
        
        turnIndicator.textContent = extraTurn ? `Player ${currentPlayer}'s Turn Again!` : `Player ${currentPlayer}'s Turn`;
        
        createBoard(); 
        board.style.pointerEvents = "auto"; // allow clicks again
    }


    async function distributeStones(startIndex, currTurnId) {
        let stones = gameState[startIndex];
        gameState[startIndex] = 0; // pick up all stones from the selected pit
        let index = startIndex;

        while (stones > 0) {
            if (turnId !== currTurnId ){
                return false; // a new turn has started, stop distribution
            }
            index = getNextIndex(index);

            // skip opponents storing pit
            if ((currentPlayer === 1 && index === p2Store) || (currentPlayer === 2 && index === p1Store)) {
                continue;
            }
            gameState[index]++;
            stones--;

            createBoard(); // update board after each stone is placed
            await new Promise(resolve => setTimeout(resolve, 800)); // stone placement delay 
        }
        // resetting the game
        if (turnId !== currTurnId) return false;

        // extra turn rule: if last stone lands in player's store, they get another turn
        if ((currentPlayer === 1 && index === p1Store) ){
            // check if the player has any valid moves left
            if (p1Pits.some(pit => gameState[pit] > 0)) {
                return true; // extra turn
            }
        }
        if (currentPlayer === 2 && index === p2Store ) {
            if (p2Pits.some(pit => gameState[pit] > 0)) {
                return true; // extra turn
            }
        }

        // extra capture rule: if last stone lands in an empty pit and the parallet pit has stones 
        const isP1Pit = p1Pits.includes(index);
        const isP2Pit = p2Pits.includes(index);
        const isOwnPit = (currentPlayer === 1 && isP1Pit) || (currentPlayer === 2 && isP2Pit);
        const oppPit = oppositePits[index];
        // capture placed stone and opposite pit stones 
        if (isOwnPit && gameState[index] === 1 && gameState[oppPit] > 0) {
            const capturedStones = gameState[oppPit] + 1;
            gameState[oppPit] = 0;
            gameState[index] = 0; 

            if (currentPlayer === 1) {
                gameState[p1Store] += capturedStones; // add to player 1's store
            }
            if (currentPlayer === 2) {
                gameState[p2Store] += capturedStones; // add to player 2's store
            }
        }

        createBoard(); 
        if (checkGameEnd()) {
            return false; // game ended, no extra turn
        }
        return false; // no extra turn
    }

    function resetGame() {
        turnId++; // increment turnId to invalidate any ongoing moves
        gameState = [0,4,4,4,4,4,4, 0,4,4,4,4,4,4];
        currentPlayer = 1;

        board.classList.remove('player1', 'player2'); // remove previous player class
        board.classList.add('player1'); // start with player 1's turn
        turnIndicator.textContent = `Player 1's Turn`;
        
        board.style.pointerEvents = "auto"; // allow interactions after reset
        createBoard();
    }
    resetButton.addEventListener("click", resetGame);

    function checkGameEnd() {
        // sum each player's total stones
        const p1Total = p1Pits.reduce((sum, pit) => sum + gameState[pit], 0);
        const p2Total = p2Pits.reduce((sum, pit) => sum + gameState[pit], 0);

        // if one players pits is all empty 
        if (p1Total === 0 || p2Total === 0) {
            // add remaining stones to players score
            gameState[p1Store] += p1Total;
            gameState[p2Store] += p2Total;

            // clear the pits
            p1Pits.forEach(pit => gameState[pit] = 0);
            p2Pits.forEach(pit => gameState[pit] = 0);

            createBoard();

            // determine winner
            if (gameState[p1Store] > gameState[p2Store]) {
                turnIndicator.textContent = "Player 1 wins!";
            } else if (gameState[p2Store] > gameState[p1Store]) {
                turnIndicator.textContent = "Player 2 wins!";
            } else {
                turnIndicator.textContent = "It's a tie!";
            }
            board.style.pointerEvents = "none"; // Disable further clicks
            return true; // game ended
        }
        return false;
    }

    board.classList.add('player1'); // start with player 1's turn
    turnIndicator.textContent = `Player 1's Turn`;
    createBoard();
});