# Adapted from Arman Ouraie, checkers.ipynb (cells 7, 8, 12, 14, 17).
# Browser adapter replaces Pygame/deepcopy and instruments the search.
# Preserve all captured pieces in long jumps, including paths to row zero.
import json
RED, WHITE = -1, 1
ROWS = COLS = 8
SQUARE_SIZE = 100
nodes = cuts = 0
weights = {"KING_VALUE": 175, "CAPTURE_VALUE": 12, "MOBILITY_VALUE": 2}

class Piece:
    PADDING = 15
    OUTLINE = 2

    def __init__(self, row, col, color):
        self.row = row
        self.col = col
        self.color = color
        self.king = False
        self.x = 0
        self.y = 0
        self.calc_pos()

    def calc_pos(self):
        self.x = SQUARE_SIZE * self.col + SQUARE_SIZE // 2
        self.y = SQUARE_SIZE * self.row + SQUARE_SIZE // 2

    def make_king(self):
        self.king = True

    def move(self, row, col):
        self.row = row
        self.col = col
        self.calc_pos()

    def __repr__(self):
        return str(self.color)

class Board:
    def __init__(self, empty=False):
        self.board = []
        self.red_left = self.white_left = 12
        self.red_kings = self.white_kings = 0
        if not empty:
            self.create_board()

    def evaluate(self):
        
        WIN_VALUE = 10000

        PIECE_VALUE = 100
        KING_VALUE = weights["KING_VALUE"]

        ADVANCEMENT_VALUE = 6

        CENTER_VALUE = 2
        KING_CENTER_VALUE = 4

        MOBILITY_VALUE = weights["MOBILITY_VALUE"]
        CAPTURE_VALUE = weights["CAPTURE_VALUE"]

        EDGE_VALUE = 3
        KING_EDGE_VALUE = 1

        if self.red_left <= 0:
            return WIN_VALUE

        if self.white_left <= 0:
            return -WIN_VALUE

        score = 0

        white_moves_count = 0
        red_moves_count = 0

        white_capture_count = 0
        red_capture_count = 0

        for piece in self.get_all_pieces(WHITE):

            if piece.king:
                score += KING_VALUE

                if 2 <= piece.row <= 5 and 2 <= piece.col <= 5:
                    score += KING_CENTER_VALUE

                if piece.col == 0 or piece.col == COLS - 1:
                    score += KING_EDGE_VALUE

            else:
                score += PIECE_VALUE

                score += piece.row * ADVANCEMENT_VALUE

                if 2 <= piece.row <= 5 and 2 <= piece.col <= 5:
                    score += CENTER_VALUE

                if piece.col == 0 or piece.col == COLS - 1:
                    score += EDGE_VALUE

            valid_moves = self.get_valid_moves(piece)
            white_moves_count += len(valid_moves)

            for skipped_pieces in valid_moves.values():
                if skipped_pieces:
                    white_capture_count += len(skipped_pieces)

        for piece in self.get_all_pieces(RED):

            if piece.king:
                score -= KING_VALUE

                if 2 <= piece.row <= 5 and 2 <= piece.col <= 5:
                    score -= KING_CENTER_VALUE

                if piece.col == 0 or piece.col == COLS - 1:
                    score -= KING_EDGE_VALUE

            else:
                score -= PIECE_VALUE

                score -= (ROWS - 1 - piece.row) * ADVANCEMENT_VALUE

                if 2 <= piece.row <= 5 and 2 <= piece.col <= 5:
                    score -= CENTER_VALUE

                if piece.col == 0 or piece.col == COLS - 1:
                    score -= EDGE_VALUE

            valid_moves = self.get_valid_moves(piece)
            red_moves_count += len(valid_moves)

            for skipped_pieces in valid_moves.values():
                if skipped_pieces:
                    red_capture_count += len(skipped_pieces)

        if red_moves_count == 0:
            return WIN_VALUE

        if white_moves_count == 0:
            return -WIN_VALUE

        score += (white_moves_count - red_moves_count) * MOBILITY_VALUE

        score += (white_capture_count - red_capture_count) * CAPTURE_VALUE

        return score
        
        pass

    def get_all_pieces(self, color):
        pieces = []
        for row in self.board:
            for piece in row:
                if piece != 0 and piece.color == color:
                    pieces.append(piece)
        return pieces

    def move(self, piece, row, col):
        self.board[piece.row][piece.col], self.board[row][col] = self.board[row][col], self.board[piece.row][piece.col]
        piece.move(row, col)

        if row == ROWS - 1 or row == 0:
            piece.make_king()
            if piece.color == WHITE:
                self.white_kings += 1
            else:
                self.red_kings += 1 

    def get_piece(self, row, col):
        return self.board[row][col]

    def create_board(self):
        for row in range(ROWS):
            self.board.append([])
            for col in range(COLS):
                if col % 2 == ((row +  1) % 2):
                    if row < 3:
                        self.board[row].append(Piece(row, col, WHITE))
                    elif row > 4:
                        self.board[row].append(Piece(row, col, RED))
                    else:
                        self.board[row].append(0)
                else:
                    self.board[row].append(0)

    def remove(self, pieces):
        for piece in pieces:
            if piece:
                self.board[piece.row][piece.col] = 0

                if piece.color == RED:
                    self.red_left -= 1
                    if piece.king:
                        self.red_kings -= 1
                else:
                    self.white_left -= 1
                    if piece.king:
                        self.white_kings -= 1

    def winner(self):
        if self.red_left <= 0:
            return WHITE
        if self.white_left <= 0:
            return RED
        return None

    def get_valid_moves(self, piece):
        moves = {}
        left = piece.col - 1
        right = piece.col + 1
        row = piece.row

        if piece.color == RED or piece.king:
            moves.update(self._traverse_left(row -1, max(row-3, -1), -1, piece.color, left))
            moves.update(self._traverse_right(row -1, max(row-3, -1), -1, piece.color, right))
        if piece.color == WHITE or piece.king:
            moves.update(self._traverse_left(row +1, min(row+3, ROWS), 1, piece.color, left))
            moves.update(self._traverse_right(row +1, min(row+3, ROWS), 1, piece.color, right))

        return moves

    def _traverse_left(self, start, stop, step, color, left, skipped=[]):
        moves = {}
        last = []
        for r in range(start, stop, step):
            if left < 0:
                break

            current = self.board[r][left]
            if current == 0:
                if skipped and not last:
                    break
                elif skipped:
                    moves[(r, left)] = last + skipped
                else:
                    moves[(r, left)] = last

                if last:
                    if step == -1:
                        row = max(r-3, -1)
                    else:
                        row = min(r+3, ROWS)
                    moves.update(self._traverse_left(r+step, row, step, color, left-1,skipped=last + skipped))
                    moves.update(self._traverse_right(r+step, row, step, color, left+1,skipped=last + skipped))
                break
            elif current.color == color:
                break
            else:
                last = [current]

            left -= 1

        return moves

    def _traverse_right(self, start, stop, step, color, right, skipped=[]):
        moves = {}
        last = []
        for r in range(start, stop, step):
            if right >= COLS:
                break

            current = self.board[r][right]
            if current == 0:
                if skipped and not last:
                    break
                elif skipped:
                    moves[(r,right)] = last + skipped
                else:
                    moves[(r, right)] = last

                if last:
                    if step == -1:
                        row = max(r-3, -1)
                    else:
                        row = min(r+3, ROWS)
                    moves.update(self._traverse_left(r+step, row, step, color, right-1,skipped=last + skipped))
                    moves.update(self._traverse_right(r+step, row, step, color, right+1,skipped=last + skipped))
                break
            elif current.color == color:
                break
            else:
                last = [current]

            right += 1

        return moves

def simulate_move(piece, move, board, skip):
    board.move(piece, move[0], move[1])
    if skip:
        board.remove(skip)

    return board

def get_all_moves(board, color):
    moves = []

    for piece in board.get_all_pieces(color):
        valid_moves = board.get_valid_moves(piece)
        for move, skip in valid_moves.items():
            temp_board = clone(board)
            temp_piece = temp_board.get_piece(piece.row, piece.col)
            new_board = simulate_move(temp_piece, move, temp_board, skip)
            new_board.action = (piece.row*8+piece.col, move[0]*8+move[1])
            moves.append(new_board)

    return moves

def minimax(position, depth, max_player: bool):

    global nodes, cuts
    nodes += 1
    if depth == 0 or position.winner() is not None:
        return position.evaluate(), position

    if max_player:
        max_eval = float('-inf')
        best_move = None

        moves = get_all_moves(position, WHITE)

        if len(moves) == 0:
            return position.evaluate(), None

        for move in moves:
            evaluation, _ = minimax(
                position=move,
                depth=depth - 1,
                max_player=False
            )

            if evaluation > max_eval:
                max_eval = evaluation
                best_move = move

        return max_eval, best_move

    else:
        min_eval = float('inf')
        best_move = None

        moves = get_all_moves(position, RED)

        if len(moves) == 0:
            return position.evaluate(), None

        for move in moves:
            evaluation, _ = minimax(
                position=move,
                depth=depth - 1,
                max_player=True
            )

            if evaluation < min_eval:
                min_eval = evaluation
                best_move = move

        return min_eval, best_move

    
def minimax_alpha_beta(position, depth, alpha, beta, max_player: bool):

    global nodes, cuts
    nodes += 1
    if depth == 0 or position.winner() is not None:
        return position.evaluate(), position

    if max_player:
        max_eval = float('-inf')
        best_move = None

        moves = get_all_moves(position, WHITE)

        if not moves:
            return position.evaluate(), None

        for move in moves:
            evaluation, _ = minimax_alpha_beta(
                position=move,
                depth=depth - 1,
                alpha=alpha,
                beta=beta,
                max_player=False
            )

            if evaluation > max_eval:
                max_eval = evaluation
                best_move = move

            if max_eval >= beta:
                cuts += 1
                return max_eval, best_move

            alpha = max(alpha, max_eval)

        return max_eval, best_move

    else:
        min_eval = float('inf')
        best_move = None

        moves = get_all_moves(position, RED)

        if not moves:
            return position.evaluate(), None

        for move in moves:
            evaluation, _ = minimax_alpha_beta(
                position=move,
                depth=depth - 1,
                alpha=alpha,
                beta=beta,
                max_player=True
            )

            if evaluation < min_eval:
                min_eval = evaluation
                best_move = move

            if min_eval <= alpha:
                cuts += 1
                return min_eval, best_move

            beta = min(beta, min_eval)

        return min_eval, best_move

def encode(board):
    return [p.color * (2 if p.king else 1) if p else 0
            for row in board.board for p in row]


def decode(values):
    board = Board(True)
    board.board = [[0]*8 for i in range(8)]
    board.red_left = board.white_left = 0
    board.red_kings = board.white_kings = 0
    for idx, value in enumerate(values):
        if not value:
            continue
        row, col = divmod(idx, 8)
        piece = Piece(row, col, WHITE if value > 0 else RED)
        piece.king = abs(value) == 2
        board.board[row][col] = piece
        if value > 0:
            board.white_left += 1
            board.white_kings += int(piece.king)
        else:
            board.red_left += 1
            board.red_kings += int(piece.king)
    return board


def clone(board):
    return decode(encode(board))


def handle(payload):
    global weights, nodes, cuts
    request = json.loads(payload)
    weights = request['weights']
    nodes = cuts = 0
    board = decode(request['board']) if request['board'] else Board()
    turn = request['turn']
    moves = get_all_moves(board, turn)
    result = {'board': encode(board), 'moves': [], 'winner': 0}
    if not moves or board.winner():
        result['winner'] = board.winner() or -turn
    elif request['ply'] >= 150:
        result['winner'] = 3
    elif turn == RED:
        result['moves'] = [(m.action, encode(m)) for m in moves]
    else:
        depth = request['depth']
        if request['prune']:
            score, best = minimax_alpha_beta(board, depth, -float('inf'), float('inf'), True)
        else:
            score, best = minimax(board, depth, True)
        result.update({'board': encode(best), 'move': best.action, 'score': score,
                       'nodes': nodes, 'cuts': cuts})
    return json.dumps(result)
