
# ----------------- OPERATIONAL ROUTES -----------------

@app.route('/api/vendor/invoices', methods=['GET'])
@jwt_required()
def get_vendor_invoices():
    current_user = get_jwt_identity()
    vendor_id = current_user.get('id')
    if current_user.get('role') != 'vendor':
        return jsonify({"error": "Unauthorized"}), 403

    invoices = Invoice.query.filter_by(vendor_id=vendor_id).all()
    
    # Auto-generate dummy invoices for demo if empty
    if not invoices:
        dummy_invoices = [
            Invoice(vendor_id=vendor_id, order_id="ORD-2024-001", amount=50000.0, status="Paid", due_date=datetime.utcnow()),
            Invoice(vendor_id=vendor_id, order_id="ORD-2024-002", amount=12500.0, status="Pending", due_date=datetime.utcnow() + timedelta(days=5)),
            Invoice(vendor_id=vendor_id, order_id="ORD-2024-003", amount=7500.0, status="Approved", due_date=datetime.utcnow() + timedelta(days=1))
        ]
        for inv in dummy_invoices:
            db.session.add(inv)
        db.session.commit()
        invoices = Invoice.query.filter_by(vendor_id=vendor_id).all()

    audit_logger.log_action(vendor_id=vendor_id, action="view_invoices", details="Viewed invoices tab", ip_address=request.remote_addr, actor_role="vendor")
    
    return jsonify([{
        "id": i.id,
        "order_id": i.order_id,
        "amount": i.amount,
        "status": i.status,
        "due_date": i.due_date.strftime("%Y-%m-%d")
    } for i in invoices]), 200

@app.route('/api/vendor/deliverables', methods=['GET'])
@jwt_required()
def get_vendor_deliverables():
    current_user = get_jwt_identity()
    vendor_id = current_user.get('id')
    if current_user.get('role') != 'vendor':
        return jsonify({"error": "Unauthorized"}), 403

    deliverables = Deliverable.query.filter_by(vendor_id=vendor_id).all()
    
    # Dummy data
    if not deliverables:
        dummy = [
            Deliverable(vendor_id=vendor_id, title="Project Phase 1 Report", order_id="ORD-2024-001", status="Approved"),
            Deliverable(vendor_id=vendor_id, title="Security Audit Logs", order_id="ORD-2024-002", status="Revision Required")
        ]
        for d in dummy:
            db.session.add(d)
        db.session.commit()
        deliverables = Deliverable.query.filter_by(vendor_id=vendor_id).all()

    return jsonify([{
        "id": d.id,
        "title": d.title,
        "order_id": d.order_id,
        "submission_date": d.submission_date.strftime("%Y-%m-%d"),
        "status": d.status,
        "file_path": d.file_path
    } for d in deliverables]), 200

@app.route('/api/vendor/deliverables/upload', methods=['POST'])
@jwt_required()
def upload_vendor_deliverable():
    current_user = get_jwt_identity()
    vendor_id = current_user.get('id')
    
    if 'file' not in request.files:
        return jsonify({'error': 'No file part'}), 400
    file = request.files['file']
    title = request.form.get('title', 'Untitled Deliverable')
    order_id = request.form.get('order_id', 'N/A')
    
    if file.filename == '':
        return jsonify({'error': 'No selected file'}), 400
        
    if file:
        filename = secure_filename(f"DELIVERABLE_{vendor_id}_{int(datetime.utcnow().timestamp())}_{file.filename}")
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(file_path)
        
        new_del = Deliverable(vendor_id=vendor_id, title=title, order_id=order_id, file_path=file_path, status="Submitted")
        db.session.add(new_del)
        db.session.commit()
        
        audit_logger.log_action(vendor_id=vendor_id, action="upload_deliverable", details=f"Uploaded: {title}", ip_address=request.remote_addr, actor_role="vendor")
        
        return jsonify({'message': 'Deliverable uploaded successfully'}), 200

@app.route('/api/vendor/notifications', methods=['GET'])
@jwt_required()
def get_vendor_notifications():
    current_user = get_jwt_identity()
    vendor_id = current_user.get('id')
    
    notifs = Notification.query.filter_by(vendor_id=vendor_id).order_by(Notification.timestamp.desc()).all()
    
    # Dummy data
    if not notifs:
        dummy = [
            Notification(vendor_id=vendor_id, type="Success", message="Verification Approved for Phase 1", severity="low"),
            Notification(vendor_id=vendor_id, type="Alert", message="Risk Score increased due to recent access pattern", severity="medium"),
            Notification(vendor_id=vendor_id, type="Warning", message="Document 'Tax Certificate' expiring soon", severity="medium")
        ]
        for n in dummy:
            db.session.add(n)
        db.session.commit()
        notifs = Notification.query.filter_by(vendor_id=vendor_id).order_by(Notification.timestamp.desc()).all()
        
    return jsonify([{
        "id": n.id,
        "type": n.type,
        "message": n.message,
        "severity": n.severity,
        "timestamp": n.timestamp.strftime("%Y-%m-%d %H:%M")
    } for n in notifs]), 200

@app.route('/api/vendor/support', methods=['GET', 'POST'])
@jwt_required()
def vendor_support():
    current_user = get_jwt_identity()
    vendor_id = current_user.get('id')
    
    if request.method == 'POST':
        data = request.get_json()
        ticket = SupportTicket(
            vendor_id=vendor_id,
            issue_type=data.get('issue_type'),
            message=data.get('message')
        )
        db.session.add(ticket)
        db.session.commit()
        
        audit_logger.log_action(vendor_id=vendor_id, action="submit_ticket", details=f"Ticket: {ticket.issue_type}", ip_address=request.remote_addr, actor_role="vendor")
        return jsonify({"message": "Support ticket submitted"}), 201
        
    else:
        tickets = SupportTicket.query.filter_by(vendor_id=vendor_id).order_by(SupportTicket.timestamp.desc()).all()
        return jsonify([{
            "id": t.id,
            "issue_type": t.issue_type,
            "message": t.message,
            "status": t.status,
            "timestamp": t.timestamp.strftime("%Y-%m-%d")
        } for t in tickets]), 200
